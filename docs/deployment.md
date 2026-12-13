# ReadEase Deployment Guide (Render + Neon)

> Check each provider's current pricing and free-tier rules on their website before relying on them, as free-tier limits can change.

## 1. Neon PostgreSQL Setup

1. Create a free project in Neon and note its two branches:
   - `main` (used by the deployed API on Render)
   - `test` (used by automated database tests in GitHub Actions)
2. In the Neon dashboard, select the **main** branch, open **Connection Details**, and copy the **pooled** connection string (the hostname contains `-pooler` and ends with `?sslmode=require`). Use this as `DATABASE_URL` on Render.
3. Select the **test** branch and copy its connection string. Add it to your GitHub repository under **Settings → Secrets and variables → Actions** as `DATABASE_URL_TEST`.

## 2. Render Web Service Setup (API)

1. In the [Render Dashboard](https://dashboard.render.com/), create a new **Web Service** connected to your GitHub repository.
2. Choose **Node** as the runtime and set:
   - **Build Command:** `npm ci`
   - **Start Command:** `npm run migrate -w apps/api && npm run start -w apps/api`
3. Under **Environment** in the Render dashboard sidebar, add these environment variables:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = your Neon `main` branch pooled connection string
   - `DATABASE_SSL` = `true`
   - `JWT_SECRET` = a random secret of at least 64 characters (never commit this)
   - `ALLOWED_ORIGINS` = your Vercel dashboard URL (placeholder `https://your-dashboard.vercel.app` until Week 7)
   - Note: Render provides `PORT` automatically; do not hard-code it (`src/config.js` reads `process.env.PORT`).
4. Every push to `main` triggers an automatic Render redeploy and runs pending SQL migrations before starting Fastify.

## Unconfirmed Provider Details

- Exact current Render free-tier monthly instance hours and idle sleep timeout were not verified live in this session; check Render's current free-tier documentation before relying on uptime expectations.
