# Abacus Bloom

Abacus Bloom is a kid-friendly abacus and mental math practice app designed for a calm, minimalist experience with parent controls, session analytics, and a subscription-ready architecture.

## What is included right now

- Product spec in `PRODUCT_SPEC.md`
- Next.js app scaffold
- Marketing landing page
- Parent registration and login with local session cookies
- Child dashboard backed by saved household data
- Interactive practice setup and player
- SQLite-backed local persistence for parent, child, sessions, questions, and answers
- Parent analytics dashboard and session history
- Admin-ready subject and module catalog at `/admin`
- Vendor-neutral SQL schema in `db/schema.sql`
- Supabase-ready production backend with Vercel deployment support

## Local stack

- UI: `Next.js`
- Styling: `Tailwind CSS`
- Database: local `SQLite` using Node's built-in `node:sqlite`
- Auth: local cookie session layer

## Production stack

When Supabase environment variables are present, the app automatically switches to:

- UI: `Next.js` on `Vercel`
- Auth: `Supabase Auth`
- Database: `Supabase Postgres`
- Session refresh: `proxy.ts` with `@supabase/ssr`
- Server data access: [src/lib/server/supabase-app-repository.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/supabase-app-repository.ts)

## Current verified flow

1. Create a parent account and first child profile at `/parent`
2. Start a practice session at `/practice`
3. Complete questions and save the session
4. Return to `/parent` to see persisted analytics and session history
5. Open `/child` to see the personalized child dashboard

## Likely next steps

1. Add multiple child profiles under one parent
2. Add full answer review and mistake replay
3. Add subscription checkout
4. Add richer admin editing tools for subjects and modules
5. Swap the repository implementation to PostgreSQL later if needed without changing the UI layer

## Recommended internet deployment

The current recommended production stack is:

- UI: `Next.js` on `Vercel Hobby`
- API: `Next.js Route Handlers` on `Vercel Functions`
- Database: `Supabase Postgres`
- Auth: `Supabase Auth`
- File storage: `Supabase Storage`

The full blueprint is documented in [DEPLOYMENT_ARCHITECTURE.md](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/DEPLOYMENT_ARCHITECTURE.md), the live Supabase setup steps are in [SUPABASE_SETUP.md](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/SUPABASE_SETUP.md), and a starter environment template is available in [.env.example](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/.env.example).

For the publish flow from this machine to GitHub and then Vercel, use [GITHUB_VERCEL_CHECKLIST.md](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/GITHUB_VERCEL_CHECKLIST.md).

## Lowest-friction paid deployment

If you want to launch with very small monthly cost and keep the current database architecture,
use `Railway + Volume + current SQLite`.

That setup is documented in [RAILWAY_DEPLOY.md](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/RAILWAY_DEPLOY.md).
