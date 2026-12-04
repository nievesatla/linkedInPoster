# linkedInPoster

Signal-driven LinkedIn post manager. Watches for current events matching the user's topics, suggests AI-drafted posts, and can auto-post on a schedule.

## Stack

- **Framework**: Next.js 15 (App Router) + TypeScript + Tailwind CSS
- **Database**: SQLite via Prisma
- **Auth**: LinkedIn OAuth 2.0 (single user)
- **Port**: 3002

## Commands

```bash
npm install              # install dependencies
npm run db:migrate       # run Prisma migrations (first time + schema changes)
npm run dev              # dev server on :3002
npm run build            # production build
npm run start            # production server on :3002
npm run db:studio        # Prisma Studio GUI
```

## Setup (first time)

1. Copy `.env.example` to `.env` and fill in LinkedIn credentials.
2. Create LinkedIn app at https://www.linkedin.com/developers/apps
   - Add products: "Share on LinkedIn" + "Sign In with LinkedIn using OpenID Connect"
   - Authorized redirect URI: `{APP_URL}/api/auth/linkedin/callback`
   - Required scopes: `openid profile email w_member_social`
3. `npm run db:migrate` to initialize the database.
4. `npm run dev` and visit `/` — click "Connect LinkedIn" banner.

## Architecture

```
src/
  app/
    page.tsx                  # Dashboard — signal cards + auto-post toggle
    settings/page.tsx         # User profile, posting tone, signal topic prefs
    api/
      auth/linkedin/route.ts  # OAuth initiation + callback handler
      signals/route.ts        # Fetch/cache signals
      posts/route.ts          # Create drafts + publish to LinkedIn
      settings/route.ts       # Read/write user profile + signal prefs
      autopost/route.ts       # Toggle auto-post on/off
  components/
    SignalCard.tsx             # Expandable signal card with post preview trigger
    PostPreview.tsx            # Post editor modal with LinkedIn preview
    AutoPostToggle.tsx         # Slider toggle for auto-post mode
  lib/
    linkedin.ts               # LinkedIn API client (OAuth, profile, createPost)
    signals.ts                # Signal fetching (stub — wire up real source)
    db.ts                     # Prisma singleton
prisma/
  schema.prisma               # DB schema
```

## Key stubs to replace

- `src/lib/signals.ts` — `fetchSignals()` returns mock data. Wire up real news/events source.
- `src/components/SignalCard.tsx` — `generateDraftPost()` does string interpolation. Replace with Claude API call using user profile context.

## LinkedIn API notes

- Posts go via `POST /rest/ugcPosts` with `X-Restli-Protocol-Version: 2.0.0`.
- `w_member_social` scope is required for posting.
- Access tokens expire in 60 days. Refresh tokens are issued if `r_liteprofile` is in scope and offline access is requested — handle in `api/auth/linkedin/route.ts`.
- Media upload: use `POST /v2/assets?action=registerUpload` before attaching images.
- 3000 character limit on post text.
