# ReadEase Deployment Guide

> Check each provider's current pricing and free-tier rules on their website before relying on them, because free-tier limits and idle policies change over time.

## 1. Neon PostgreSQL Setup

1. Create a free project in Neon with two branches:
   - `production` (or `main`, depending on Neon project defaults) — used by the deployed API on Render
   - `test` — used by automated database tests in GitHub Actions
2. On the **production** (`main`) branch, open **Connection Details** and copy the **pooled** connection string (the hostname includes `-pooler` and ends with `?sslmode=require`).
3. On the **test** branch, copy its connection string and add it in your GitHub repository under **Settings → Secrets and variables → Actions** as `DATABASE_URL_TEST`.

## 2. Render Web Service Setup (API)

1. In the [Render Dashboard](https://dashboard.render.com/), create a **Web Service** connected to your GitHub repository.
2. Set:
   - **Runtime:** Node
   - **Build Command:** `npm ci`
   - **Start Command:** `npm run migrate -w apps/api && npm run start -w apps/api`
3. Each deploy automatically runs `src/db/migrate.js` first so pending SQL files in `apps/api/src/db/migrations/` are applied before Fastify listens on `process.env.PORT`.
4. Add the API environment variables in **Environment** (see table below).
5. Note on cold starts: free-tier web services and Neon computes suspend when idle, so the first request after a quiet period can take several seconds.

## 3. Vercel Setup (Web Dashboard)

1. Import your GitHub repository in the Vercel dashboard.
2. Under **Settings → General / Build & Development Settings** (verified against Vercel Vite docs), set:
   - **Root Directory:** `apps/web` (must be set in the Vercel dashboard before Vercel reads `apps/web/vercel.json`)
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. `apps/web/vercel.json` provides the SPA rewrite rule (`/(.*) -> /index.html`) so direct visits or page refreshes on `/profiles`, `/words`, and `/account` do not 404.
4. Under **Environment Variables**, set `VITE_API_URL` to your Render service URL (for example `https://readease-api.onrender.com`).
5. Copy your deployed Vercel URL (for example `https://readease-web.vercel.app`) and set it in Render's `ALLOWED_ORIGINS` variable so browser CORS requests succeed.
6. Optional E2E CI: set the GitHub repository variable `PLAYWRIGHT_BASE_URL` to your Vercel URL so `.github/workflows/ci.yml` runs the Playwright test automatically on push.

## 4. Pointing the Extension at Production

The extension has no build step and reads its API base URL from two places:

1. Update `API_BASE_URL` in `apps/extension/shared/constants.js` to your Render API URL.
2. Update `host_permissions` in `apps/extension/manifest.json` to `["https://<your-render-host>/*"]`.
3. Reload the unpacked extension at `chrome://extensions` (or re-package with `node scripts/package-extension.mjs`).

## 5. Free Uptime Monitor

To reduce cold-start delays on the free API server:

1. Create a free HTTP(S) monitor on a service such as UptimeRobot or cron-job.org (check their current free-tier terms first).
2. Configure it to send a `GET` request every `10` minutes to `https://<your-render-host>/v1/health`.

## 6. Environment Variables Reference

| Variable            | Set in                | Meaning                                      | Format / Example                                           |
| ------------------- | --------------------- | -------------------------------------------- | ---------------------------------------------------------- |
| `NODE_ENV`          | Render                | Runtime mode                                 | `production`                                               |
| `PORT`              | Render (auto)         | Listening port provided by Render            | Integer (`10000`, read automatically)                      |
| `DATABASE_URL`      | Render                | Neon `main` branch pooled Postgres URL       | `postgres://user:pass@ep-...-pooler.../db?sslmode=require` |
| `DATABASE_SSL`      | Render                | Enable TLS for Postgres pool                 | `true`                                                     |
| `JWT_SECRET`        | Render                | HS256 signing secret (never commit)          | Random string, at least 64 characters                      |
| `ALLOWED_ORIGINS`   | Render                | Allowed CORS origins (comma-separated)       | `https://your-dashboard.vercel.app`                        |
| `DATABASE_URL_TEST` | GitHub Actions secret | Neon `test` branch Postgres URL for CI tests | `postgres://user:pass@ep-.../db?sslmode=require`           |
| `VITE_API_URL`      | Vercel                | Public API URL baked into Vite bundle        | `https://your-api.onrender.com`                            |
