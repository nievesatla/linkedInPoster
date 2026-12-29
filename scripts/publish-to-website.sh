#!/bin/bash
# Adds a published LinkedIn post to the carousel on Alex's website
# (github.com/nievesatla/alexnieves, src/data/linkedin-posts.json) and pushes
# straight to main, which triggers the GitHub Pages deploy.
#
# Pushing to main is a deliberate exception Alex approved on 2026-12-29 for
# this one data file only (the post is already public on LinkedIn). Every
# other change to the website goes through a PR.
#
# Usage: publish-to-website.sh <post-url> <YYYY-MM-DD> <file-with-post-text>
# Env:   BOT_TOKEN (optional) for the Telegram result message.
set -euo pipefail

URL="$1"; DATE="$2"; TEXT_FILE="$3"

HERE="$(cd "$(dirname "$0")/.." && pwd)"
CLONE="$HERE/.website-sync"          # dedicated clone, git-ignored
REPO="git@github.com:nievesatla/alexnieves.git"
DATA="src/data/linkedin-posts.json"
CHAT_ID=8600044939
BRANCH="${BRANCH:-main}"            # override only for testing
DRY_RUN="${DRY_RUN:-}"              # set to 1 to stop before pushing
export PATH="/home/claude-telegram/.local/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

notify() {
  [[ -n "${BOT_TOKEN:-}" ]] || return 0
  curl -sf -X POST "https://api.telegram.org/bot${BOT_TOKEN}/sendMessage" \
    -d chat_id="$CHAT_ID" --data-urlencode text="$1" > /dev/null || true
}
fail() { echo "ERROR: $1" >&2; notify "Website update failed for your LinkedIn post from $DATE: $1"; exit 1; }
trap 'fail "unexpected error on line $LINENO"' ERR

# Fresh copy of main
if [[ ! -d "$CLONE/.git" ]]; then
  git clone -q "$REPO" "$CLONE"
fi
cd "$CLONE"
git fetch -q origin "$BRANCH"
git checkout -q -B "$BRANCH" "origin/$BRANCH"
git reset -q --hard "origin/$BRANCH"
git clean -qfd

[[ -f "$DATA" ]] || fail "$DATA is not on the website's main branch yet (is the LinkedIn carousel PR merged?)"

# Add the entry (skip if the URL is already there), keep 2-space JSON
ADDED=$(python3 - "$DATA" "$URL" "$DATE" "$TEXT_FILE" <<'EOF'
import json, sys
path, url, date, text_file = sys.argv[1:]
text = open(text_file, encoding="utf-8").read().strip()[:3000]
posts = json.load(open(path, encoding="utf-8"))
if any(p.get("url") == url for p in posts):
    print("exists")
else:
    posts.append({"url": url, "date": date, "text": text})
    with open(path, "w", encoding="utf-8") as f:
        json.dump(posts, f, indent=2, ensure_ascii=False)
        f.write("\n")
    print("added")
EOF
)
if [[ "$ADDED" == "exists" ]]; then
  echo "Post already on the website; nothing to do."
  exit 0
fi

# Validate with the site's own checker
if [[ ! -d node_modules ]] || [[ package-lock.json -nt node_modules ]]; then
  npm ci --silent --no-audit --no-fund > /dev/null 2>&1 || fail "npm ci failed"
fi
CHECK=$(npm run --silent check:linkedin 2>&1) || fail "the site's post check rejected the entry: $CHECK"

git config user.name AlexNieves
git config user.email 48529310+nievesatla@users.noreply.github.com
git add "$DATA"
git commit -q -m "Add LinkedIn post from $DATE"
if [[ -n "$DRY_RUN" ]]; then
  echo "DRY RUN: would push $(git rev-parse --short HEAD) to $BRANCH"; git show --stat HEAD | tail -3; exit 0
fi
[[ "$BRANCH" == main ]] || fail "refusing to push a test branch"
git push -q origin main || fail "git push to main failed"

echo "Pushed $(git rev-parse --short HEAD): $URL"
notify "Your LinkedIn post from $DATE is on its way to alexnieves (pushed to main). The site updates in a minute or two."
