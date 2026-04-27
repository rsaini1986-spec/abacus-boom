# Supabase + Vercel Setup

This app now supports a production path where the existing UI and `/api/*` routes stay the same, but the backend switches from local `SQLite + custom cookies` to `Supabase Auth + Postgres` when Supabase environment variables are present.

## 1. Create the Supabase project

1. Create a new Supabase project.
2. Open the SQL Editor.
3. Run [supabase/migrations/0001_vercel_supabase.sql](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/supabase/migrations/0001_vercel_supabase.sql).

That creates:

- auth-linked `public.users`
- child profiles
- subscriptions
- subject/module catalog
- practice sessions, questions, and answers
- audit logs
- row-level security policies

## 2. Collect the environment variables

Preferred current key names:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

Legacy fallbacks still supported by this codebase:

- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## 3. Set Vercel environment variables

In the Vercel project settings, add:

```bash
NEXT_PUBLIC_APP_URL=https://your-project.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx
SUPABASE_SECRET_KEY=sb_secret_xxx
DATABASE_URL=postgresql://postgres:password@db.your-project-id.supabase.co:5432/postgres
```

`DATABASE_URL` is optional for the running app today, but useful for future migrations and admin tooling.

## 4. Configure Supabase Auth URLs

In Supabase Auth settings:

- Site URL: `https://your-project.vercel.app`
- Add your Vercel preview URLs if you want preview deployments to support sign-in

## 5. Deploy to Vercel

1. Push this repo to GitHub.
2. Import the repo into Vercel.
3. Confirm the framework is `Next.js`.
4. Add the environment variables above.
5. Deploy.

## 6. What the production app now uses

- `proxy.ts` to refresh Supabase auth cookies
- [src/lib/server/supabase-auth.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/supabase-auth.ts) for parent sign-up/sign-in/sign-out
- [src/lib/server/supabase-app-repository.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/supabase-app-repository.ts) for household data, analytics, and session persistence
- [src/lib/supabase](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/supabase) for browser/server/admin Supabase clients

## 7. Current behavior

- If Supabase env vars are present, the app uses Supabase automatically.
- If they are absent, the app falls back to the current local `SQLite` flow for development.

That lets us keep local work moving while still making Vercel deployment production-ready.
