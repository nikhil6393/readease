# Architectural Decisions

## Firefox id

readease@nikhil.example

## Decisions

### 2026-12-13 — Free Cloud Hosting Choices (Neon, Render, Vercel)

We chose Neon Postgres, Render (free web service), Vercel Hobby, and GitHub Actions so the entire stack runs without paid plans, credit cards, Docker, or local database servers. Neon provides standard PostgreSQL with separate `main` and `test` branches so CI tests run in isolation without touching production data, and migrating to Supabase later only requires changing `DATABASE_URL`. Render builds from GitHub and runs SQL migrations on startup before serving the Fastify API. Vercel Hobby hosts the static Vite React dashboard.

### 2026-12-13 — Agent Rules Location, Empty Scaffold Placeholders, and Workspace Manifest

We placed the workspace agent rules in `AGENTS.md` at the repository root (the standard discovery path alongside `CONTRIBUTING.md`) and created `.gitkeep` files inside empty scaffold directories from `PROJECT_SPEC.md` so Git tracks the full monorepo directory structure before application code is added in later weeks. These `.gitkeep` files will be removed as each directory receives its source files. We also added a minimal `packages/contracts/package.json` manifest (with no code or dependencies) so npm workspaces resolves cleanly and `npm test` passes in CI before Week 1 code is added. We kept `ReadEase_full-stack_plan_v3.md` at the repository root as the source plan document.

### 2026-12-13 — Week 1 Bundled Fonts, Icons, and Extension Test Manifest

We bundled Regular (`400`) and Bold (`700`) `.woff2` files from each font's official GitHub repository, all licensed under the SIL Open Font License, Version 1.1:

- **Lexend:** `https://raw.githubusercontent.com/googlefonts/lexend/main/fonts/lexend/webfonts/Lexend-Regular.woff2` and `Lexend-Bold.woff2` (OFL-1.1).
- **Atkinson Hyperlegible:** `https://raw.githubusercontent.com/googlefonts/atkinson-hyperlegible/main/fonts/webfonts/AtkinsonHyperlegible-Regular.woff2` and `AtkinsonHyperlegible-Bold.woff2` (OFL-1.1).
- **OpenDyslexic:** `https://raw.githubusercontent.com/antijingoist/opendyslexic/main/compiled/OpenDyslexic-Regular.woff2` and `OpenDyslexic-Bold.woff2` (OFL-1.1).

We added a minimal `apps/extension/package.json` (with `"type": "module"` and `"test": "node --test tests/*.test.js"`, zero runtime dependencies) so `npm test` runs extension unit tests in CI, and a minimal `options/options.html` page so `manifest.json`'s `options_page` resolves cleanly until full profile controls are built in Week 2. We generated simple geometric 16, 32, 48, and 128 px PNG icons using `#1F5FBF` and `#FAF6EC` from `tokens.css`.

### 2026-12-13 — Week 2 Mozilla Readability.js and Reader Mode Location

We downloaded `apps/extension/lib/Readability.js` from `https://raw.githubusercontent.com/mozilla/readability/main/Readability.js` (`@mozilla/readability` version `0.6.0`, Apache-2.0 License). To keep the repository layout identical to `PROJECT_SPEC.md` without adding an extra file, Reader mode lives directly inside `apps/extension/content/content.js`.

### 2026-12-13 — Week 3 Health Route and Deployment Docs

We placed the `GET /v1/health` route in `apps/api/src/routes/health.js` and wrote Render/Neon setup instructions in `docs/deployment.md` as requested in Week 3. We also installed all eight `PROJECT_SPEC.md` API dependencies in `apps/api/package.json` (`fastify`, `zod`, `pg`, `argon2`, `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, `jsonwebtoken`) so Render's `npm ci` and CI build validate the full dependency tree from Week 3 onward.

### 2026-12-13 — Week 4 Datamuse Syllables, Shared HTTP Helper, and Contracts

From the real saved response in `docs/api-samples/datamuse-sf.json`, Datamuse (`?sp=reading&md=sf`) returns `numSyllables` as an integer count (`2`) and frequency tags (`"f:91.064097"`), without syllable-split parts. We therefore map Datamuse metadata to `{ count, parts: [] }` rather than guessing hyphenated parts. We also extracted the 6-second `AbortController` fetch helper into `apps/api/src/services/http.js` to avoid duplicating timeout and error-wrapping logic across all six service modules, and placed shared route constants and Zod schemas in `packages/contracts/index.js`.

### 2026-12-13 — Week 5 Extension API Base URL Placeholder

Because the extension has no build step, its API URL lives in `API_BASE_URL` inside `apps/extension/shared/constants.js` (currently the placeholder `https://readease-api.example`) and in `host_permissions` in `apps/extension/manifest.json`. Once your Render API is deployed, replace `https://readease-api.example` in both places with your real Render service URL.

### 2026-12-13 — Week 6 Hard-Word Highlighting Module

We placed the `IntersectionObserver` hard-word scanner in `apps/extension/content/hardwords.js` (loaded after `content/wordcard.js` in `manifest.json`) so both `wordcard.js` and `hardwords.js` stay single-purpose and under 200 lines.

### 2026-12-13 — Week 7 Web Dashboard Token Storage Trade-off and Layout Styles

Because the deployed dashboard (`vercel.app`) and API (`onrender.com`) live on separate domains, cross-site `httpOnly` cookies are blocked by default in modern browsers. We keep the short-lived (15-minute) access token strictly in JavaScript memory and store the rotating refresh token in `localStorage` (`apps/web/src/api/client.js`). Trade-off: `localStorage` is readable by scripts on the page if an XSS bug occurs, so we mitigate risk with zero third-party scripts, React's escaped rendering, `@fastify/helmet` headers, and refresh token reuse revocation on the backend. We kept `apps/web/src/styles/tokens.css` identical to `apps/extension/shared/tokens.css`, placed dashboard layout CSS in `apps/web/src/styles/app.css`, and placed Playwright config/tests under `apps/web/tests/e2e/`.

### 2026-12-13 — Week 8 Vercel SPA Rewrite and Extension Permissions

We added `apps/web/vercel.json` with a catch-all rewrite to `/index.html` so React Router paths (`/profiles`, `/words`, `/account`) work on browser refresh when `apps/web` is deployed on Vercel. In `apps/extension/manifest.json`, we removed the unused `"scripting"` permission discovered during the security pass so only actively used permissions (`storage`, `activeTab`, `contextMenus`) remain.

### 2026-12-13 — Readable Layout Lock (`left-align`, `65ch`, underlined links)

We added `readableLayout` (default `true`, toggleable in the popup) to `apps/extension/content/content.js` and `shared/defaults.js` to enforce left alignment (removing justified text), cap paragraph/list measure at `65ch`, and keep links underlined across all themes.

### 2026-12-14 — A/B Study Metrics, `X-Cache` Header, and `Alt+B` Bypass

To support controlled before/after evaluation without compromising anonymity, migration `008_study_ab_metrics.sql` extends `study_ratings` with `condition` (`baseline` | `readease`), `word_count`, and `comprehension_correct` while preserving the absence of any `user_id` column, paired with an authenticated `GET /v1/study/export` CSV/JSON endpoint and `StudyPage` in `apps/web`. Cached lookups on `GET /v1/words/:word` and `GET /v1/summary/:title` emit `X-Cache: HIT | MISS` headers by observing whether `cache.getOrFetch` runs an upstream fetcher. In `apps/extension/content/content.js`, `Alt+B` toggles an in-memory bypass flag so users can compare original and styled pages instantly without mutating saved settings.
