# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.
# Commit Messages
Under no circumstance can you add author notes to commit messages

# linkedInPoster

Signal-driven LinkedIn post manager. Pulls recent high-strength business signals, lets the user draft a post from one, and publishes to LinkedIn. Auto-post on a schedule is planned (toggle exists, no scheduler yet). Roadmap lives in `TASKS.md`.

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind 3, Prisma 6 on SQLite, LinkedIn OAuth 2.0 (single user). Port **3002**, bound to `0.0.0.0`.

## Commands

```bash
npm install
npm run db:migrate       # prisma migrate dev — first run + every schema change
npm run dev              # dev server on :3002
npm run build            # prisma generate && next build
npm run start            # production server on :3002
npm run db:studio        # Prisma Studio
npx tsc --noEmit         # type-check (there is no lint or test script)
```

## Running on the Pi

The app runs as the systemd unit `linkedin-poster` (`linkedin-poster.service`, gitignored). It runs **`npm run dev`** as user `claude-telegram` and appends stdout/stderr to `dev.log`. That means it hot-reloads on file edits, so saved changes go live right away. Restart with `sudo systemctl restart linkedin-poster`. Check `dev.log` for request status codes and errors.

## Setup (first time)

1. Copy `.env.example` to `.env`. Vars: `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_REDIRECT_URI`, `NEXT_PUBLIC_APP_URL`, `DATABASE_URL`.
2. LinkedIn app (https://www.linkedin.com/developers/apps): add the "Share on LinkedIn" and "Sign In with LinkedIn using OpenID Connect" products. The redirect URI must match `LINKEDIN_REDIRECT_URI` exactly. Scopes are `openid profile email w_member_social`.
3. `npm run db:migrate`, then visit `/` and click "Connect LinkedIn".

`prisma/migrations/` and `*.db` are gitignored, so migrations are local-only. A fresh checkout builds its schema from `schema.prisma` through `db:migrate`.

## Architecture

**Single-user model.** `LinkedInAccount` and `UserProfile` are singleton rows hard-coded to `id: 1`. Every route reads and upserts `where: { id: 1 }`. Keep that convention unless you're deliberately adding multi-user support.

**Signal flow** (`GET /api/signals` → `src/lib/signals.ts`):
- The route returns cached `Signal` rows whose `expiresAt` is in the future. If none are left, it calls `fetchSignals()` and stores the results with a 4-hour expiry.
- `fetchSignals()` is **not a stub**. It opens a separate project's database read-only through `better-sqlite3`: `/mnt/charlie/clt-bd-intel/data/charlie.db`, table `signals`, last 14 days, top 20: companies in Alex's open pursuits first, then companies where he holds contacts (strength >= 0.5). Pursuit status is used only for selection and never passed to the post prompt. That data belongs to the Charlie BD-intel project. Never write to it.
- The `topics` argument (from `SignalPreference`) is currently ignored, so preferences don't filter signals yet.

**Draft → publish flow:**
- `SignalCard.tsx` calls `POST /api/generate-post` when a card is expanded, and again with `take` when Alex fills the "Your take" box.
- `/api/generate-post` runs the `claude` CLI (full path, Sonnet 5.5, no tools, `cwd` = tmpdir so no CLAUDE.md is loaded) with the writing skill from `writing/` (git-ignored: the voice profile and samples are personal, and this repo is public), the brief `Alex_Nieves_Post_Writing_Brief.txt`, and the signal. Posts are opinion-first: Alex's view leads, the news is context.
- `PostPreview.tsx` POSTs to `/api/posts` with `{ signalId, content, linkUrl, publish }`.
- The route always creates a `Post` row first, with status `draft`, or `queued` if publishing. When publishing, it calls `createPost()` and then sets status to `posted` (with `linkedInPostId`) or to `failed` (with `errorMsg`).

**Website sync** (`src/lib/website.ts` → `scripts/publish-to-website.sh`): when `/api/posts` publishes successfully, it starts a detached job that adds `{url, date, text}` to `src/data/linkedin-posts.json` in a dedicated clone of nievesatla/alexnieves (`.website-sync/`, git-ignored), runs the site's `npm run check:linkedin`, commits "Add LinkedIn post from <date>" (no attribution), and pushes to the site's main. Pushing to main is an exception Alex approved on 2026-12-29 for this file only; all other website changes go through PRs. URL format: `https://www.linkedin.com/feed/update/<urn>/`. Reports on Telegram using `BOT_TOKEN` from `.env`. Test with `DRY_RUN=1 BRANCH=<branch>`; it never pushes a non-main branch.

**LinkedIn client** (`src/lib/linkedin.ts`):
- Posts go to the legacy **`POST https://api.linkedin.com/v2/ugcPosts`** with the header `X-Restli-Protocol-Version: 2.0.0`. Not `/rest/`. The post ID comes back in the `x-restli-id` header.
- The author URN is `urn:li:person:{linkedInId}`, where `linkedInId` is the OIDC `sub` from `/v2/userinfo`.
- `shareMediaCategory` is `ARTICLE` when there's a `linkUrl`, `IMAGE` when there's a `mediaAssetUrn`, otherwise `NONE`. Image upload (`POST /v2/assets?action=registerUpload`) isn't implemented yet.
- Post text is limited to 3000 characters.

**OAuth:**
- `/api/auth/linkedin` redirects the user to LinkedIn.
- `/api/auth/linkedin/callback` exchanges the code, fetches the profile and upserts the account. It then redirects to `/?auth=success` or `/?auth_error=...`.
- The `state` param is generated but never checked in the callback.
- Access tokens last 60 days. There is no refresh flow: when the token expires, `/api/posts` returns 401 and the user has to reconnect. LinkedIn only issues refresh tokens to approved partner apps, so expect `refreshToken` to be null.

**Settings:** `PATCH /api/settings` upserts the profile fields. If the body includes `signalPreferences`, it **deletes all existing preferences and recreates them** from the request. `POST /api/autopost` with `{ enabled }` flips `autoPostEnabled`. Nothing reads that flag yet.
