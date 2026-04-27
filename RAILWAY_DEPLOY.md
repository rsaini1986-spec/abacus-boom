# Railway Deployment

This app is now prepared for the `Railway + Volume + current SQLite` approach.

## Recommended production shape

- App host: `Railway`
- App runtime: `Next.js` standalone server
- Database: current local `SQLite` file
- Persistence: `Railway Volume`
- Auth: current cookie/session auth already in the app

## What changed in the code

- [next.config.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/next.config.ts)
  - enabled `output: "standalone"` for Railway-style self-hosted Next.js deployment
- [package.json](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/package.json)
  - `start` now runs the standalone server
  - added a Node engine floor because the app uses `node:sqlite`
- [src/lib/server/database.ts](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/src/lib/server/database.ts)
  - database path now supports:
    - `SQLITE_DB_PATH`
    - `DATA_DIR`
    - `RAILWAY_VOLUME_MOUNT_PATH`
    - fallback to local `./data`

## Environment variables

For Railway, the simplest setup is:

- `NODE_ENV=production`
- `DATA_DIR=/app/data`

Optional:

- `SQLITE_DB_PATH=/app/data/abacus-bloom.sqlite`

You only need one of these:

1. `DATA_DIR=/app/data`
2. `SQLITE_DB_PATH=/app/data/abacus-bloom.sqlite`

I recommend `DATA_DIR=/app/data` because it keeps the config cleaner.

## Railway volume setup

Create one persistent volume and mount it to:

- `/app/data`

That matches Railway’s own volume guidance for apps that write to a relative `./data` directory.

## Deploy steps

### 1. Push the repo to GitHub

Railway deploys most smoothly from GitHub.

### 2. Create a Railway project

In Railway:

1. `New Project`
2. `Deploy from GitHub Repo`
3. select this repository

### 3. Add a persistent volume

Attach one volume to the service with mount path:

- `/app/data`

### 4. Add environment variables

Set:

```env
NODE_ENV=production
DATA_DIR=/app/data
```

Optional if you want an explicit file path:

```env
SQLITE_DB_PATH=/app/data/abacus-bloom.sqlite
```

### 5. Public domain

In Railway:

1. open the deployed service
2. go to `Settings`
3. open `Networking`
4. click `Generate Domain`

That gives the app a public URL.

## Build and start behavior

Railway’s Next.js guide recommends:

- `output: "standalone"`
- a `start` script that runs the standalone server

This repo now follows that.

## What persists

With the Railway volume mounted at `/app/data`, these will persist across restarts and redeploys:

- parent accounts
- child profiles
- practice sessions
- session audit data
- analytics history

## Limitations of this approach

This is a good MVP/early-production deployment, but it has real limits:

1. SQLite is best with a single app instance
2. horizontal scaling is not the right fit
3. advanced production analytics and multi-instance concurrency are better on Postgres

So this is the recommended path if your goal is:

- launch fast
- keep fees low
- avoid a bigger database migration right now

## When to migrate later

Move to Postgres later if you need:

- multiple replicas
- higher write concurrency
- multi-region architecture
- stronger reporting and admin tooling
- billing/subscription complexity

## Official references

- Railway Next.js guide: https://docs.railway.com/guides/nextjs
- Railway volumes guide: https://docs.railway.com/guides/volumes
- Railway volumes reference: https://docs.railway.com/volumes/reference
- Railway pricing: https://docs.railway.com/pricing
