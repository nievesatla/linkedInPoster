# LinkedIn Poster — Task List

## In Progress / Next Up

- [ ] Wire up real signal source — replace stub in `src/lib/signals.ts` with a live feed (RSS, NewsAPI, Perplexity Sonar, or similar). Decide source with Alex.
- [ ] AI post generation — replace `generateDraftPost()` stub in `SignalCard.tsx` with a Claude API call that uses the user's profile (role, bio, tone) to write a contextually relevant post from the signal.
- [ ] Define content feeding mechanism — how signals get created: manual entry, URL paste, news aggregator, cron job, or on-demand fetch.

## Setup / Auth

- [ ] LinkedIn OAuth setup — create app at https://www.linkedin.com/developers/apps, add "Share on LinkedIn" product, set redirect URI, populate `.env` from `.env.example`.
- [ ] Tailscale serving — expose app on Tailscale Funnel or serve on 192.168.1.5:3002 and configure Tailscale access. Update `NEXT_PUBLIC_APP_URL` and `LINKEDIN_REDIRECT_URI` accordingly.

## Features to Build

- [ ] Media upload — implement LinkedIn Asset Upload API (`POST /v2/assets`) so posts can include images. `src/lib/linkedin.ts` has the `mediaAssetUrn` field ready; just needs the upload flow.
- [ ] Auto-post scheduler — cron job or background worker that runs when `autoPostEnabled=true`, picks the best unposted signal, generates a post, and publishes it up to `autoPostMaxPerDay` times/day.
- [ ] Post history page — `/posts` route showing all posted/drafted items with status, LinkedIn link, and performance notes.
- [ ] Refresh token flow — LinkedIn tokens expire in 60 days. Implement token refresh using `refresh_token` in `src/app/api/auth/linkedin/route.ts`.
- [ ] User characteristics editor — the Settings page has the shell; needs to be tied into the AI post generation so tone/role/bio actually shapes the output.
- [ ] Signal expiry / refresh — signals expire after 4 hours. Add a manual "Refresh signals" button to the dashboard.
- [ ] Error notifications — if auto-post fails, send a Telegram message via the bot.

## Polish

- [ ] Mobile-responsive check on the card grid.
- [ ] Skeleton loading state while signals fetch.
- [ ] Dark mode (optional).
