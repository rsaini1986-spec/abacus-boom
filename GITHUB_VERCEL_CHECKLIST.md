# GitHub + Vercel Checklist

Use this checklist when you are ready to publish the app from this machine to GitHub and then deploy it with Vercel + Supabase.

## 1. Local repo sanity

- Confirm `.env.example` is committed, but real `.env` files are not.
- Confirm local-only folders like `.next`, `node_modules`, and `data` are ignored.
- Keep Node pinned to `24.x` for Vercel compatibility.

## 2. Create the Git repo

From the project folder:

```bash
git init
git add .
git commit -m "Initial Vercel + Supabase app"
```

If Git asks for identity:

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

## 3. Create the GitHub repo

1. Create a new empty GitHub repository.
2. Copy the remote URL.
3. Connect and push:

```bash
git remote add origin https://github.com/your-name/your-repo.git
git branch -M main
git push -u origin main
```

## 4. Prepare Supabase

1. Create the Supabase project.
2. Run [supabase/migrations/0001_vercel_supabase.sql](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/supabase/migrations/0001_vercel_supabase.sql).
3. Copy:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SECRET_KEY`

Detailed setup is in [SUPABASE_SETUP.md](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/SUPABASE_SETUP.md).

## 5. Import into Vercel

1. Import the GitHub repo into Vercel.
2. Confirm framework detection is `Next.js`.
3. Set Node version to `24.x` if you want it explicit in project settings.
4. Add env vars from [.env.example](/Users/rahulsaini/Documents/Codex/2026-04-25/i-want-an-app-to-help/.env.example).
5. Deploy.

## 6. Configure Supabase Auth

In the Supabase dashboard:

- Site URL: `https://your-project.vercel.app`
- Add preview URLs if you want preview deployments to support sign-in

## 7. Smoke test after deploy

- Open `/parent`
- Create a parent + child account
- Start a session on `/practice`
- Finish one session
- Confirm analytics on `/parent` and `/parent/analytics`
- Confirm `/admin` loads seeded subjects and modules

## 8. Nice-to-have next

- Add a custom domain in Vercel
- Move child photos from `photo_data_url` to Supabase Storage object paths
- Add Stripe only after the free flow is stable
