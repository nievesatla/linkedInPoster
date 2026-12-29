# LinkedIn Poster — Task List

## Done

- [x] LinkedIn OAuth and posting via `/v2/ugcPosts` (first live post 2026-12-04)
- [x] Signal source: Charlie BD database, read-only. Company news for Alex's open pursuits first, then companies where he has contacts (strength >= 0.5), last 14 days.
- [x] AI post generation through the `claude` CLI (Sonnet 5.5), using the writing skill in `writing/` (git-ignored), Alex's voice profile, and the post writing brief
- [x] Opinion-first posts: Alex's view leads, the news is context. Optional "Your take" box rebuilds the draft around his own position.
- [x] Drafts page, signal rejection, user profile
- [x] Login expiry reminder: daily 9 AM cron sends a Telegram message in the last 10 days before the token expires (current token expires 2027-02-02)

- [x] Website sync: after a post goes live, `scripts/publish-to-website.sh` adds it to the LinkedIn carousel on alexnieves (`src/data/linkedin-posts.json`) and pushes to the site's main (approved exception for this one file). Result reported on Telegram, log in `website-sync.log`. Needs the carousel PR (`claude/linkedin-carousel`) merged on the website first.

## Next Up

- [ ] Lock down access. The app has no login and is exposed publicly through Tailscale Funnel. Move it to tailnet-only (`tailscale serve`) or add auth before anything else.
- [ ] Second audit pass on drafts if banned patterns keep slipping through (negative parallelism, one-line closers).
- [ ] Use `SignalPreference` topics to filter signals (currently ignored).
- [ ] Manual "Refresh signals" button (signals cache for 4 hours).

## On Hold

- [ ] Auto-post scheduler. Not turned on yet by Alex's choice. When built: auto-draft plus a Telegram approval ping, not blind posting. Respect `autoPostEnabled` and `autoPostMaxPerDay`.
- [ ] Error notifications via Telegram when a post fails (pairs with the scheduler).

## Backlog

- [ ] Post history page: `/posts` route with status, LinkedIn link, and notes.
- [ ] Image upload: LinkedIn Asset Upload API (`POST /v2/assets?action=registerUpload`). One media type per post, so an image replaces the article preview card. Low priority; the preview card is preferred for now.
- [ ] Mobile-responsive check on the card grid.
- [ ] Skeleton loading state while signals fetch.
- [ ] Dark mode (optional).

## Not Possible

- Token refresh: LinkedIn doesn't issue refresh tokens to this app type. Reconnect manually every 60 days (the reminder covers it).
