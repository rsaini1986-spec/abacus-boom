# Internet Deployment Architecture

## Recommended stack

For a free public deployment of this app, the best fit is:

- UI: `Next.js` on `Vercel Hobby`
- API: `Next.js Route Handlers` on `Vercel Functions`
- Database: `Supabase Postgres`
- Auth: `Supabase Auth`
- File storage: `Supabase Storage`

The app now has an implementation path for that architecture in:

- [proxy.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/proxy.ts)
- [src/lib/server/supabase-auth.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/supabase-auth.ts)
- [src/lib/server/supabase-app-repository.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/supabase-app-repository.ts)
- [supabase/migrations/0001_vercel_supabase.sql](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/supabase/migrations/0001_vercel_supabase.sql)

This is the cleanest version of the architecture because:

1. the app is already a Next.js project, so Vercel is the lowest-friction host
2. the app needs durable storage, and Vercel explicitly says SQLite is not suitable in its serverless environment
3. Supabase gives us Postgres, Auth, and Storage in one place, which keeps the free setup simple

## Why the current local SQLite setup should not be used online

The app currently stores data in a local SQLite file through `node:sqlite`.

That is good for local development, but not for a public internet deployment on Vercel because:

- Vercel documents that SQLite cannot be used as a persistent serverless database
- Vercel Functions have a read-only filesystem and only writable `/tmp` scratch space
- serverless instances do not share one central writable SQLite file

So the online architecture should move persistence from `data/abacus-bloom.sqlite` to hosted Postgres.

## Free-tier fit as of April 27, 2026

### Vercel

- `Vercel Hobby` is free
- Vercel supports automatic deployments from Git pushes
- Vercel is the native deployment platform for Next.js

### Supabase

- the `Supabase Free Plan` allows `2 free projects`
- free plan quotas include:
  - `500 MB` database size per project
  - `1 GB` storage
  - `50,000` monthly active users

Those limits are enough for an MVP, demo, pilot classroom, or early parent rollout.

## Target architecture

```mermaid
flowchart LR
  U[Parent / Child Browser] --> UI[Next.js UI on Vercel]
  UI --> API[Next.js Route Handlers on Vercel]
  API --> AUTH[Supabase Auth]
  API --> DB[Supabase Postgres]
  API --> STORAGE[Supabase Storage]
  UI --> TTS[Browser Speech Synthesis]
```

## UI architecture

The UI stays mostly the same:

- landing page: `/`
- parent dashboard: `/parent`
- child dashboard: `/child`
- practice page: `/practice`
- parent analytics: `/parent/analytics`
- admin catalog: `/admin`

### Client responsibilities

- render the kid-friendly practice player
- play browser voice with `SpeechSynthesis`
- collect answers and timing
- call API routes for auth, profile data, analytics, and session writes
- display parent analytics and session audit views

### UI code that can stay

Most of the current UI can remain:

- `src/components/practice/practice-experience.tsx`
- `src/components/parent-dashboard-client.tsx`
- `src/components/child-dashboard-client.tsx`
- `src/components/parent-analytics-page-client.tsx`

## API architecture

Keep the BFF pattern:

- browser talks only to this Next.js app
- Next.js route handlers talk to Supabase

### Recommended API routes

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/me`
- `GET /api/analytics`
- `POST /api/practice/session`
- future:
  - `GET /api/admin/subjects`
  - `POST /api/admin/subjects`
  - `GET /api/admin/modules`
  - `POST /api/admin/modules`

### API responsibilities

- validate request payloads
- read the authenticated user session
- fetch child profile and household data
- write practice sessions and answers
- produce analytics snapshots for dashboards
- enforce plan and premium rules
- write audit logs

### Recommended internal structure

```text
Browser
  -> Next.js Route Handler
    -> service/repository layer
      -> Supabase Auth / Postgres / Storage
```

Recommended server layers:

- `src/lib/server/auth/`
- `src/lib/server/repositories/`
- `src/lib/server/services/`
- `src/lib/server/validation/`

## Database architecture

Use `Supabase Postgres` as the production database.

The current schema in [db/schema.sql](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/db/schema.sql) is already a good starting point for the hosted design.

### Core tables

- `users`
- `child_profiles`
- `subscription_plans`
- `user_subscriptions`
- `subjects`
- `feature_modules`
- `practice_sessions`
- `session_questions`
- `session_answers`
- `audit_logs`

### Auth model

Recommended production model:

- authentication managed by `Supabase Auth`
- application profile data stored in:
  - `parent_profiles`
  - `child_profiles`

Two valid approaches:

1. keep a custom `users` table linked to Supabase Auth user IDs
2. split into `parent_profiles` and keep auth identities in `auth.users`

For this app, the implemented production model is:

- `auth.users` for sign-in identity
- `public.users` linked 1:1 to `auth.users`
- `child_profiles` for child data

### Suggested production relational model

```mermaid
erDiagram
  AUTH_USERS ||--o{ PARENT_PROFILES : owns
  PARENT_PROFILES ||--o{ CHILD_PROFILES : has
  CHILD_PROFILES ||--o{ PRACTICE_SESSIONS : completes
  PRACTICE_SESSIONS ||--o{ SESSION_QUESTIONS : contains
  SESSION_QUESTIONS ||--o{ SESSION_ANSWERS : records
  SUBJECTS ||--o{ PRACTICE_SESSIONS : categorizes
  SUBJECTS ||--o{ FEATURE_MODULES : extends
  PARENT_PROFILES ||--o{ USER_SUBSCRIPTIONS : purchases
  SUBSCRIPTION_PLANS ||--o{ USER_SUBSCRIPTIONS : defines
  AUTH_USERS ||--o{ AUDIT_LOGS : acts
```

## Storage architecture

Use `Supabase Storage` for:

- child profile photos
- future certificates
- future worksheets
- future voice assets if you later upload recorded voice packs

Recommended buckets:

- `child-photos`
- `certificates`
- `worksheets`

Important production change:

- replace `photoDataUrl` persistence with a stored object path or public URL

## Analytics architecture

The current app already stores session-level and answer-level data.

For online deployment:

- write every session to `practice_sessions`
- write each prompt to `session_questions`
- write each answer to `session_answers`
- compute dashboard metrics from SQL views or server-side aggregation

### Recommended analytics outputs

- total sessions
- total questions answered
- average accuracy
- average response time
- best topic
- weakest topic
- daily activity for last 7 days
- recent sessions list

### Good production option

Create SQL views for:

- `parent_analytics_summary`
- `child_topic_mastery`
- `daily_practice_activity`

That keeps the API lightweight and consistent.

## Security model

Use this security split:

- browser uses `NEXT_PUBLIC_SUPABASE_URL`
- browser uses `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Vercel server uses `SUPABASE_SERVICE_ROLE_KEY` only for trusted server tasks

### Recommended protection rules

- row-level security on all user data tables
- child rows only visible to the owning parent
- session rows only visible to the owning household
- admin-only writes for `subjects` and `feature_modules`

## Deployment flow

```mermaid
flowchart LR
  DEV[Local development] --> GIT[GitHub repository]
  GIT --> VERCEL[Vercel project]
  VERCEL --> PROD[Public production URL]
  VERCEL --> SUPA[Supabase project]
```

### Deployment steps

1. push this project to GitHub
2. create a Vercel project and import the repo
3. create a Supabase project
4. run the production schema on Supabase Postgres
5. add environment variables in Vercel
6. switch repository/auth implementation from local SQLite to Supabase
7. deploy and test:
   - registration
   - login
   - practice save
   - analytics page
   - child photo upload

## What I recommend changing in this codebase next

### Keep

- the current page structure
- the current UI components
- the current practice generator
- the current browser voice logic
- the current analytics presentation components

### Replace

- `src/lib/server/database.ts`
- `src/lib/server/app-repository.ts`
- cookie-only local auth logic
- `photoDataUrl` file persistence

### Introduce

- Supabase client config
- server-side repository for Postgres
- Supabase Auth session handling
- storage upload helper for child photos
- migration scripts for schema setup

## Practical rollout plan

### Phase 1

Deploy fast with:

- Vercel
- Supabase Auth
- Supabase Postgres
- Supabase Storage

Features online:

- parent sign up / login
- one child profile
- practice sessions
- analytics
- child photo upload

### Phase 2

Add:

- multiple child profiles
- premium plans with Stripe
- admin editing tools
- certificates
- teacher/classroom mode

## Recommended final architecture decision

If the goal is:

- free to launch
- public on the internet
- minimal infrastructure work
- room to scale later

Then the best architecture is:

- `UI`: Next.js on Vercel
- `API`: Next.js Route Handlers on Vercel
- `DB`: Supabase Postgres
- `Auth`: Supabase Auth
- `Storage`: Supabase Storage

## Official references

- Vercel Hobby Plan: https://vercel.com/docs/accounts/plans/hobby
- Vercel Git deployments: https://vercel.com/docs/deployments/git
- Vercel Next.js deployment: https://vercel.com/docs/frameworks/nextjs
- Vercel on SQLite: https://vercel.com/guides/is-sqlite-supported-in-vercel
- Vercel filesystem/runtime notes: https://vercel.com/docs/functions/runtimes
- Supabase Auth: https://supabase.com/docs/guides/auth
- Supabase billing and free plan quotas: https://supabase.com/docs/guides/platform/billing-on-supabase
- Supabase database overview: https://supabase.com/docs/guides/database/overview
- Supabase storage pricing and free quota: https://supabase.com/docs/guides/platform/manage-your-usage/storage-size
