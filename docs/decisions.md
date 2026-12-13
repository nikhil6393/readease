# Architectural Decisions

## Firefox id

readease@nikhil.example

## Decisions

### 2026-12-13 — Free Cloud Hosting Choices (Neon, Render, Vercel)

We chose Neon Postgres, Render (free web service), Vercel Hobby, and GitHub Actions so the entire stack runs without paid plans, credit cards, Docker, or local database servers. Neon provides standard PostgreSQL with separate `main` and `test` branches so CI tests run in isolation without touching production data, and migrating to Supabase later only requires changing `DATABASE_URL`. Render builds from GitHub and runs SQL migrations on startup before serving the Fastify API. Vercel Hobby hosts the static Vite React dashboard.

### 2026-12-13 — Agent Rules Location, Empty Scaffold Placeholders, and Workspace Manifest

We placed the workspace agent rules in `AGENTS.md` at the repository root (the standard discovery path alongside `CONTRIBUTING.md`) and created `.gitkeep` files inside empty scaffold directories from `PROJECT_SPEC.md` so Git tracks the full monorepo directory structure before application code is added in later weeks. These `.gitkeep` files will be removed as each directory receives its source files. We also added a minimal `packages/contracts/package.json` manifest (with no code or dependencies) so npm workspaces resolves cleanly and `npm test` passes in CI before Week 1 code is added. We kept `ReadEase_full-stack_plan_v3.md` at the repository root as the source plan document.
