# ReadEase full-stack plan

Dec 13, 2026 · @nikhil

ReadEase becomes a full-stack project: a browser extension, a Node.js API with a Postgres database, and a React dashboard, built in eight part-time weeks on free tiers, with the extension still working offline without the server.

## Stack

Everything is JavaScript, so you learn one language and share code and conventions across all three apps. Free-tier limits change often, so check each host's current limits before you deploy. Everything runs in the cloud: the database, the API and the dashboard are hosted from Week 3 onward, and nothing needs Docker, a local database or a local server. The only step on your own computer is loading the extension into your browser, because browsers can only load an extension from a folder.

| Part               | Technology                                                                                               | Why                                                                                                                                                               |
|--------------------|----------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Extension          | Manifest V3, plain JavaScript, HTML, CSS                                                                 | No build step, easy to debug, works in Chrome, Edge and Firefox                                                                                                   |
| Backend API        | Node.js 20, Fastify, Zod validation                                                                      | Fast, small, schema-first, simple to test                                                                                                                         |
| Database           | PostgreSQL on Neon, plain SQL migrations, pg driver                                                      | Real relational design that interviewers expect; no ORM to hide the SQL. Neon is plain Postgres, so moving to Supabase later means changing only DATABASE_URL     |
| Auth               | Email and password, argon2id hashing, short-lived access token, rotating refresh token                   | Standard pattern you can explain                                                                                                                                  |
| Web dashboard      | React, Vite, React Router                                                                                | Common stack, free static hosting                                                                                                                                 |
| Tests              | node:test for backend and extension logic, Vitest for the dashboard, Playwright for one end-to-end flow  | Covers each layer                                                                                                                                                 |
| Quality            | ESLint, Prettier, GitHub Actions                                                                         | Keeps the repo clean on every push                                                                                                                                |
| Hosting            | Render free web service (API), Neon Postgres (database), Vercel Hobby (dashboard), a free uptime monitor | All free without a card at the time of writing (check each signup page). The free API server sleeps when idle, so a free monitor pings /v1/health to keep it warm |
| Config and secrets | Host settings pages: Render, Vercel and GitHub Actions secrets | No .env file on your computer, and every outside API is keyless, so there are no paid keys to manage |
| Development database | Neon branches: main for the deployed API, test for automated tests | Nothing to install or run on your computer, no Docker |

The extension's core features (styling, ruler, focus mode, reader mode, read aloud) never need the server. The server adds shared caching, accounts, cloud profiles, a saved word list and an opt-in study.

## Free hosting and environment variables

Every service below has a free plan that, at the time of writing, needs no credit card to start. Check each provider's signup and pricing page before you rely on it, because free plans change. Choices and reasons:

- **Database: Neon.** It is standard Postgres, so the pg driver and plain SQL migrations work unchanged. Its compute suspends when idle and wakes on the next query, so the first query after a quiet period is slow. Use the pooled connection string and turn ssl on. Create two branches in the Neon dashboard: main for the deployed API and test for automated tests, so tests never touch real data.

- **Backup database: Supabase.** Also plain Postgres, so only DATABASE_URL changes. You already know it, but here you would use only its database, not its auth or storage. Its free projects can pause after a period of inactivity, so read the current policy before choosing it as the main database.

- **API: Render free web service.** Builds from your GitHub repo and redeploys on every push, with a start command that runs the migrations and then the server. It sleeps after a period without traffic, so set up a free uptime monitor (UptimeRobot or cron-job.org) to call /v1/health every 10 minutes, and read Render's current idle and monthly-hours rules first.

- **Dashboard: Vercel Hobby.** You already use Vercel. It serves the Vite build as a static site from GitHub, with VITE_API_URL set in its settings. The Hobby plan is meant for personal, non-commercial projects, which fits this one. Cloudflare Pages is the alternative.

- **Testing and CI: GitHub Actions.** It runs lint and tests on every push. Database tests run there against the Neon test branch through a repository secret, so nothing needs Docker or a database on your computer. Never point tests at the main branch.

- **Cost.** The only paid item in the plan is the optional \$5 Chrome Web Store fee. Skip it and publish on Firefox Add-ons and Edge Add-ons.

Environment variables. The API reads these from the environment and validates them with Zod at startup. The dashboard reads one, VITE_API_URL, at build time.

| Variable                     | Set in                | Value                                                                       |
|------------------------------|-----------------------|-----------------------------------------------------------------------------|
| NODE_ENV                     | Render                | production                                                                  |
| PORT                         | Render                | Render provides it; read it, never hard-code it                             |
| DATABASE_URL                 | Render                | Neon pooled connection string for the main branch                           |
| DATABASE_SSL                 | Render                | true (Neon and Supabase require ssl)                                        |
| DATABASE_URL_TEST            | GitHub Actions secret | Neon connection string for the test branch; database tests use it           |
| JWT_SECRET                   | Render                | a random value of at least 64 characters, different from every other secret |
| ALLOWED_ORIGINS              | Render                | the Vercel dashboard URL; separate several with commas                      |
| VITE_API_URL (apps/web only) | Vercel                | the Render API URL                                                          |

Make the production JWT_SECRET once and paste it only into Render's settings page. Use a random string of at least 64 characters from a trusted password generator, or Render's own generated value if its settings page offers one.

The committed .env.example files list the variable names with placeholder values, like these. Real values go only into the host settings pages:

```
# .env.example at the repo root (placeholders only)
NODE_ENV=production
PORT=3000
DATABASE_URL=postgres://USER:PASSWORD@HOST/DBNAME?sslmode=require
DATABASE_SSL=true
DATABASE_URL_TEST=postgres://USER:PASSWORD@HOST/DBNAME?sslmode=require
JWT_SECRET=replace-with-a-random-value-of-at-least-64-characters
ALLOWED_ORIGINS=https://your-dashboard.vercel.app

# apps/web/.env.example
VITE_API_URL=https://your-api.onrender.com
```

Rules: commit only the .env.example files, which hold placeholders. Real values live only in Render, Vercel and GitHub Actions secrets, so no .env file is needed on your computer. JWT_SECRET exists only in Render. VITE\_ variables are visible in the browser, so put only the public API URL there. The extension has no build step and no env file, so its API URL stays in shared/constants.js. If a secret ever leaks, make a new JWT_SECRET, which signs everyone out.

## Architecture

![architecture · extension, dashboard, API, database, outside APIs](readease-architecture.png)

architecture · extension, dashboard, API, database, outside APIs

The extension and the dashboard both reach the API over HTTPS. Only the API calls the six outside services, and it stores their answers in the database so each word is fetched once for all users. The extension keeps a local copy of settings and word cards, so its core features work with the server off.

## Repository layout

One monorepo with npm workspaces, so one git clone and one set of lint rules cover all three apps.

```
readease/
  package.json              workspaces, shared scripts (lint, format, test)
  .github/workflows/ci.yml  lint and test on every push
  PROJECT_SPEC.md  CONTRIBUTING.md  README.md  PRIVACY.md  LICENSE
  docs/                     architecture.md, decisions.md, api-samples/, openapi.yaml
  packages/
    contracts/              shared constants and Zod schemas (API paths, message types)
  apps/
    extension/
      manifest.json
      background/           service-worker.js, api-client.js, sync.js
      content/              content.js, ruler.js, focus.js, tts.js, wordcard.js, writing.js
      popup/  options/  lib/Readability.js  assets/fonts/  assets/icons/
      shared/               tokens.css, constants.js, defaults.js, settings.js, messages.js
      tests/
    api/
      src/
        server.js  app.js  config.js
        routes/             auth.js, profiles.js, words.js, writing.js, wordlist.js, study.js, account.js
        services/           dictionary.js, datamuse.js, wiki.js, arasaac.js, languagetool.js, translate.js
        db/                 pool.js, migrations/001_init.sql ..., migrate.js
        plugins/            auth.js, rate-limit.js, errors.js
      tests/
    web/
      index.html  vite.config.js
      src/                  main.jsx, App.jsx, pages/, components/, api/, styles/tokens.css
      tests/
  scripts/                  test-apis.mjs, package-extension.mjs
```

Each folder has one job, and every constant (route paths, storage keys, message types) is defined once in packages/contracts or apps/extension/shared.

## Database tables

Seven tables, each created by a numbered SQL migration file.

| Table          | Columns                                                                                          | Purpose                                           |
|----------------|--------------------------------------------------------------------------------------------------|---------------------------------------------------|
| users          | id (uuid), email (unique), password_hash, created_at, deleted_at                                 | Accounts                                          |
| refresh_tokens | id, user_id, token_hash, expires_at, revoked_at, created_at                                      | Rotating login sessions; only a hash is stored    |
| profiles       | id, user_id, name, settings (jsonb), is_active, updated_at                                       | Cloud copy of the reading profiles                |
| saved_words    | id, user_id, word, definition, created_at, unique(user_id, word)                                 | Personal word list                                |
| api_cache      | key (primary), api_name, payload (jsonb), fetched_at, expires_at                                 | Shared cache of outside API answers, no user data |
| study_consents | user_id (primary), consented_at, withdrawn_at                                                    | Opt-in record for the research study              |
| study_ratings  | id, anonymous_id (random uuid), font, theme, comfort_score (1 to 5), reading_seconds, created_at | Anonymous ratings with no link to a user          |

Study ratings are stored with a random id that is not tied to an account, so the data can be shared in a paper without exposing anyone.

## Backend API endpoints

All routes live under /v1, return JSON, and validate input with Zod. "Auth" means a valid access token.

| Method and path         | Auth                  | What it does                                                               |
|-------------------------|-----------------------|----------------------------------------------------------------------------|
| GET /health             | No                    | Returns status and database connectivity                                   |
| POST /v1/auth/register  | No                    | Creates an account from email and password                                 |
| POST /v1/auth/login     | No                    | Returns an access token and a refresh token                                |
| POST /v1/auth/refresh   | Refresh token         | Rotates the refresh token and returns a new pair                           |
| POST /v1/auth/logout    | Yes                   | Revokes the refresh token                                                  |
| GET /v1/words/:word     | Optional              | Returns one word card: syllables, meanings, synonyms, pictogram, frequency |
| GET /v1/summary/:title  | Optional              | Returns a Simple Wikipedia summary                                         |
| POST /v1/writing/check  | Optional              | Checks up to 2000 characters of text for spelling and grammar              |
| POST /v1/translate      | Optional              | Translates a word or sentence                                              |
| GET /v1/profiles        | Yes                   | Lists the user's profiles                                                  |
| POST /v1/profiles       | Yes                   | Creates a profile                                                          |
| PUT /v1/profiles/:id    | Yes                   | Updates a profile                                                          |
| DELETE /v1/profiles/:id | Yes                   | Deletes a profile                                                          |
| GET /v1/wordlist        | Yes                   | Lists saved words                                                          |
| POST /v1/wordlist       | Yes                   | Saves a word                                                               |
| DELETE /v1/wordlist/:id | Yes                   | Removes a saved word                                                       |
| POST /v1/study/consent  | Yes                   | Records opt-in or withdrawal                                               |
| POST /v1/study/ratings  | Yes, consent required | Stores one anonymous rating                                                |
| GET /v1/account/export  | Yes                   | Downloads all of the user's data as JSON                                   |
| DELETE /v1/account      | Yes                   | Deletes the account and all its data                                       |

Word, summary, writing and translate routes work without login at a lower rate limit, so the extension is useful before anyone signs up.

## Security and privacy rules

Once there is a server and accounts, the project holds personal data, so these rules are part of the build, not an extra.

- **Passwords:** hash with argon2id, never log or return them, and enforce a minimum length of 10 characters.

- **Tokens:** access tokens last 15 minutes. Refresh tokens are random, stored only as a hash, rotated on every use, and revoked on logout. If an old refresh token is reused, revoke all of that user's tokens.

- **No page content, ever.** The extension sends only the selected word, or the text the user clicked "Check my writing" on, up to 2000 characters. The server does not log request bodies.

- **Input validation:** every route validates params, query and body with Zod, and rejects unknown fields.

- **SQL:** parameterized queries only, never string-built SQL.

- **Rate limits:** per IP for anonymous requests, per user for signed-in ones, with a stricter limit on login and register.

- **CORS:** allow only the dashboard origin and the extension origin, never \*.

- **Headers:** use @fastify/helmet defaults, and send HTTPS-only cookies if cookies are used.

- **Secrets:** read from environment variables, keep a .env.example with no real values, and never commit .env.

- **User rights:** the dashboard offers data export and account deletion, and deletion removes every row tied to the user.

- **Dependencies:** run npm audit in CI and keep dependencies few.

- **Extension permissions:** request only what is used, and list the API host in host_permissions.

## Eight-week plan

Each week ends with something you can run and demonstrate. If you fall behind, cut the study ratings in Week 8 first, then translate, then hard-word highlighting.

| Week | Work                                                                                                                                        | Done when                                                                        |
|------|---------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------|
| 1    | Monorepo, spec and rules, CI, extension popup and text styling; create free Neon, Render and Vercel accounts and read their free-tier pages | Wikipedia restyles from the popup; npm run lint and npm test pass in CI          |
| 2    | Ruler, focus mode, reader mode, local profiles                                                                                              | All visual features work on five test sites                                      |
| 3    | Read aloud with word highlight; backend scaffold, Neon database, migrations, deploy to Render, health route                                                 | GET /health returns OK from the Render URL, and CI is green                          |
| 4    | Words, summary, writing and translate routes with shared cache, validation and rate limits                                                  | Second request for a word is served from the cache table; tests cover each route |
| 5    | Accounts, refresh tokens, cloud profiles; extension sign-in and sync                                                                        | A profile saved on one browser appears on another; extension works signed out    |
| 6    | Extension word card, hard-word highlighting and writing helper using the API                                                                | Double-click shows the card; repeat lookups work offline from local cache        |
| 7    | React dashboard: login, profiles, saved words, export and delete account                                                                    | You can manage everything from the website                                       |
| 8    | Study consent and ratings, security pass, deployment, README, store submission                                                              | API and dashboard live on free hosting; extension submitted                      |

## Building it with Antigravity

Give Antigravity one prompt at a time, review its plan, test the result yourself, then commit.

1.  **Setup (20 minutes).** Install Node.js 20 and Git; no Docker is needed. Create free accounts on GitHub, Neon, Render and Vercel, read each free-tier page, and in Neon create two branches named main and test. Create an empty folder named readease, run git init, connect it to a new empty GitHub repository, and open it in Antigravity.

2.  **Run Prompt 0 once.** It writes the spec and the strict rules that every later prompt must follow.

3.  **Run Prompts 1 to 8 in order.** Paste one prompt, ask for the plan first, read it, then approve.

4.  **Test every phase yourself.** For the extension, open chrome://extensions, turn on Developer mode, click Load unpacked and choose apps/extension (this is the one step on your computer). For the API, push to GitHub and open the Render URL once it has deployed. For the dashboard, push and open the Vercel URL. Check the green tick on the GitHub Actions run, because that is where database tests run.

5.  **Commit when it works.** Run npm run lint and npm test first, and paste any failure back to the agent.

6.  **If the agent goes wrong,** stop it, run git checkout ., and run the same prompt again with one extra line saying what failed.

## Prompt 0: spec and strict rules

Run this once, before any code. It creates the project spec and the rules every later prompt must obey.

```
You are helping me build ReadEase, a full-stack project that makes web pages easier to read for people with dyslexia. It has three apps in one npm-workspaces monorepo: a Manifest V3 browser extension (apps/extension), a Node.js REST API (apps/api) and a React dashboard (apps/web). I am a second-year B.Tech student, so keep code simple, readable and well commented.

Do this now and write no application code yet. Show me your plan first.

PART 1: create PROJECT_SPEC.md with these sections.

Goal: restyle any web page for easier reading, read text aloud, look up words, and sync reading profiles through an account. The extension must keep working offline and signed out for its core features.

Tech: Node.js 20, JavaScript ES modules everywhere (no TypeScript). Extension: Manifest V3, plain JavaScript, HTML, CSS, no framework, no bundler. API: Fastify, Zod, PostgreSQL through the pg package with plain SQL migrations, argon2 for password hashing, @fastify/helmet, @fastify/cors, @fastify/rate-limit, jsonwebtoken. Web: React, Vite, React Router. Tests: node:test for api and extension logic, Vitest for web, Playwright for one end-to-end flow. Quality: ESLint, Prettier, GitHub Actions. Database and hosting, all free and with no paid keys: Neon Postgres with two branches, main and test; Render free web service (API); Vercel Hobby (dashboard); GitHub Actions (CI). Nothing runs locally: no Docker, no docker-compose and no localhost servers.

Repository layout:
  readease/ package.json (workspaces), .github/workflows/ci.yml, PROJECT_SPEC.md, CONTRIBUTING.md, README.md, PRIVACY.md, LICENSE, .editorconfig, .gitignore, eslint.config.js, .prettierrc, .env.example
  docs/ architecture.md, decisions.md, api-samples/, openapi.yaml
  packages/contracts/ shared route paths and Zod schemas used by api and web
  apps/extension/ manifest.json, background/ (service-worker.js, api-client.js, sync.js), content/ (content.js, ruler.js, focus.js, tts.js, wordcard.js, writing.js), popup/, options/, lib/Readability.js, assets/fonts/, assets/icons/, shared/ (tokens.css, constants.js, defaults.js, settings.js, messages.js), tests/
  apps/api/ src/ (server.js, app.js, config.js, routes/, services/, db/ with pool.js, migrate.js and migrations/, plugins/), tests/
  apps/web/ index.html, vite.config.js, src/ (main.jsx, App.jsx, pages/, components/, api/, styles/tokens.css), tests/
  scripts/ test-apis.mjs, package-extension.mjs

Extension features that work offline with no server: font, size, letter spacing, word spacing and line height controls; color themes (cream, pastel blue, pastel yellow, dark, custom); reading ruler; focus mode; reader mode using Mozilla Readability.js; read aloud with window.speechSynthesis and word highlighting; local profiles and per-site overrides.

Backend features: accounts, cloud profile sync, word card endpoint, Simple Wikipedia summary, writing check, translate, saved word list, opt-in anonymous study ratings, account export and delete.

Outside APIs, free and keyless, called ONLY from apps/api/src/services and cached in the api_cache table: Free Dictionary https://api.dictionaryapi.dev/api/v2/entries/en/{word}; Datamuse https://api.datamuse.com/words; Simple Wikipedia https://simple.wikipedia.org/api/rest_v1/page/summary/{title}; ARASAAC https://api.arasaac.org/v1/pictograms/en/search/{word}; LanguageTool https://api.languagetool.org/v2/check; MyMemory https://api.mymemory.translated.net/get. The extension never calls these directly.

Database tables: users, refresh_tokens, profiles, saved_words, api_cache, study_consents, study_ratings, each created by a numbered SQL file in apps/api/src/db/migrations.

API routes under /v1: GET /health; POST auth/register, auth/login, auth/refresh, auth/logout; GET words/:word; GET summary/:title; POST writing/check; POST translate; GET, POST profiles and PUT, DELETE profiles/:id; GET, POST wordlist and DELETE wordlist/:id; POST study/consent; POST study/ratings; GET account/export; DELETE account.

Privacy: the extension sends only the selected word, or the text the user clicked "Check my writing" on (at most 2000 characters), never page content. The server never logs request bodies. No analytics or tracking anywhere.

PART 2: create CONTRIBUTING.md and a rules file for the agent containing exactly these rule sets, and obey them from now on.

RULE SET 1, STRICT ANTI-HALLUCINATION
1. Never invent an API, endpoint, JSON field, browser extension method, manifest key, npm package, library function or file URL. If you are not sure it exists, write "UNSURE" and check the official documentation (developer.chrome.com/docs/extensions, developer.mozilla.org, fastify.dev, node-postgres.com, react.dev, vite.dev, or the API's own docs page) or run it and look at the real result.
2. Before writing code for an outside API, call the endpoint with curl or a Node script, save one real response in docs/api-samples/<api-name>.json, and write the code from that real response, not from memory.
3. Before adding an npm package, run npm view <package> version to confirm it exists, and tell me why it is needed.
4. Never claim a test passed, a page worked or code ran unless you actually ran it in this session. Paste the command and its real output. If you could not run it, write "NOT VERIFIED" and tell me exactly how to verify it.
5. Never invent download links. Fonts and libraries (Readability.js, Lexend, Atkinson Hyperlegible, OpenDyslexic) must come from their official GitHub release or Google Fonts page. If you cannot download a file, stop and tell me; do not create a fake or empty placeholder.
6. No placeholder code, no TODO stubs, no functions that return fake data. Anything marked done must work.
7. For every non-obvious browser, Fastify or database call, add a one-line comment with the documentation URL it comes from.
8. End every task with three lists: VERIFIED (with evidence), NOT VERIFIED (with how to check), and ASSUMPTIONS I MADE.
9. If my request conflicts with PROJECT_SPEC.md or is technically impossible, say so before coding.

RULE SET 2, UI THAT DOES NOT LOOK AI-GENERATED
1. Create apps/extension/shared/tokens.css and apps/web/src/styles/tokens.css with identical values and use only those values: one accent color #1F5FBF; text #1A1A1A on background #FAF6EC; border #D8D2C2; spacing scale 4, 8, 12, 16, 24, 32 px; border radius 4 px; font stack "Lexend", system-ui, sans-serif; type sizes 14, 16, 20, 28 px.
2. Forbidden: gradients, glassmorphism, shadows heavier than a 1px border, purple or neon colors, emoji or sparkle icons, decorative animation, hero sections, icon-on-top feature card grids, pill buttons everywhere, centered marketing headings, and words like "seamless", "powerful", "unlock" or "supercharge".
3. Use native controls (button, input, select, label, input type range, input type checkbox) with light styling. Left-align all text. Labels are plain sentence-case nouns and verbs, for example "Letter spacing", "Reset", "Read aloud", "Sign in".
4. The popup is a stacked list of labeled rows with thin dividers. The dashboard is a plain two-column layout with a text sidebar and simple tables and forms, like an admin settings page, not a landing page.
5. Every interactive element has a visible 2 px accent focus outline, a minimum 32 px hit area and WCAG AA contrast. No animation by default, and none at all when prefers-reduced-motion is set.
6. Messages are short, calm and specific, for example "Dictionary is not available right now.", never cute or apologetic.

RULE SET 3, WELL-MANAGED CODEBASE
1. Keep exactly the structure in PROJECT_SPEC.md. Do not add folders or files outside it without telling me why in docs/decisions.md.
2. Extension modules: the service worker is declared with "type": "module" in the manifest; popup and options use script type="module"; content scripts are classic scripts listed in the manifest in dependency order that share one global object named ReadEase and use no import or export. Files in apps/extension/shared are plain scripts that attach to globalThis.ReadEase, and module files load them with a side-effect import such as import "../shared/constants.js". The extension has no build step and cannot import from packages/contracts, so its API paths live in apps/extension/shared/constants.js and a test checks they match packages/contracts.
3. One file has one job and stays under 200 lines. One function does one thing and stays under 40 lines. Clear names, no abbreviations, no commented-out code, no dead code, no console.log in committed code (use the Fastify logger in the API).
4. In the API, routes only parse input and call services; services hold the logic; db code lives only in apps/api/src/db and in small repository functions. Every error goes through one error plugin that returns { error: { code, message } } with the right status.
5. Configuration comes only from environment variables read in apps/api/src/config.js and validated with Zod at startup. Keep .env.example current and never commit .env. The variables are PORT, DATABASE_URL, DATABASE_SSL, DATABASE_URL_TEST, JWT_SECRET, ALLOWED_ORIGINS and NODE_ENV. Use only free services that need no credit card and no paid API key; if something would need a key or a card, stop and tell me.
6. Every pure function and every route gets a test. Run npm run lint and npm test before every commit and show the real output.
7. Git: small commits, imperative messages (for example "Add reading ruler"), one feature per commit, never commit node_modules, .env or built files.
8. Record every non-obvious choice as a dated paragraph in docs/decisions.md, and keep docs/architecture.md and docs/openapi.yaml matching the code.

PART 3: create the monorepo scaffold: root package.json with workspaces ["apps/*", "packages/*"] and scripts dev, lint, format and test; devDependencies eslint and prettier only at the root; eslint.config.js; .prettierrc; .editorconfig; .gitignore; .env.example; .github/workflows/ci.yml that reads DATABASE_URL_TEST from GitHub Actions secrets and runs npm ci, npm run lint and npm test; all folders from the layout above; and the two tokens.css files fully written. Create docs/decisions.md with a heading "Firefox id" and, under it, the value readease@nikhil.example (change it now if you want a different id), plus a dated paragraph recording the hosting choices (Neon, Render, Vercel) and why. Run npm install and npm run lint, then commit with the message "Add spec, rules and monorepo scaffold".
```

## Prompt 1: Week 1, extension popup and text styling

Goal: restyle Wikipedia from the popup, with CI passing.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Build Week 1 in apps/extension. Show me your plan before you write code.

1. manifest.json: Manifest V3, name "ReadEase", version "0.1.0", description "Make any web page easier to read.", permissions storage, activeTab, scripting, contextMenus; background service worker background/service-worker.js with "type": "module"; default popup popup/popup.html; options page options/options.html; a content script list in dependency order (shared/constants.js, shared/defaults.js, shared/settings.js, shared/messages.js, content/content.js) with content/content.css, matching http and https pages at document_idle; icons from assets/icons; web_accessible_resources for assets/fonts. Leave host_permissions empty for now.

2. Fonts: add @font-face rules in content/content.css for Lexend, Atkinson Hyperlegible and OpenDyslexic. Download the official open-source woff2 files from their official GitHub or Google Fonts releases into assets/fonts, and record each source URL and license in docs/decisions.md. If you cannot download one, stop and tell me.

3. shared/defaults.js, settings.js, messages.js: default settings object (enabled true, font Lexend, size 120, letterSpacing 0.05, wordSpacing 0.15, lineHeight 1.7, theme cream, custom colors), a loadSettings function, a saveSettings function and a migrateSettings function for older versions, all stored in chrome.storage.sync under one key named readeaseSettings. Only settings.js touches chrome.storage.sync. Add node:test tests for migrateSettings and for default values.

4. popup/popup.html, popup.js, popup.css: 340 px wide settings panel following Rule Set 2, with a switch for the whole extension; a font select (Default, OpenDyslexic, Lexend, Atkinson Hyperlegible); range inputs for font size (100 to 200 percent), letter spacing (0 to 0.3 em), word spacing (0 to 0.6 em) and line height (1.2 to 2.4); theme buttons Cream, Pastel blue, Pastel yellow, Dark, Custom (two color inputs); a Reset button. Every control has a visible label, a focus outline and works by keyboard.

5. content/content.js: read settings on load and inject one <style id="readease-style"> that sets CSS custom properties and applies them to body and text elements with !important, excluding code, pre, kbd, svg, canvas, video, img and icon fonts. Listen to chrome.storage.onChanged so popup changes apply instantly. When enabled is false, remove the style tag. Use a debounced MutationObserver (200 ms) so single-page apps stay styled.

6. background/service-worker.js: set default settings on install and nothing else.

7. Make sure .github/workflows/ci.yml runs successfully with the new tests.

Finish with the three lists from Rule Set 1, then a numbered manual test: load apps/extension unpacked in chrome://extensions, open en.wikipedia.org/wiki/Dyslexia, change every control, confirm the page changes instantly, switch the extension off and confirm the page returns to normal. Commit with the message "Week 1: extension popup and text styling".
```

## Prompt 2: Week 2, ruler, focus, reader mode, local profiles

Goal: every visual feature works on five test sites (Wikipedia, a news site, Reddit, Medium, GitHub).

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Week 1 is done and committed. Build Week 2 in apps/extension. Show me your plan before you write code.

1. Reading ruler (content/ruler.js): a fixed-position, pointer-events none div, full width, 48 px tall, semi-transparent yellow, that follows the mouse vertically, updated once per animation frame. Toggle with Alt+R and a popup switch. Respect prefers-reduced-motion.

2. Focus mode (content/focus.js): when on, dim every paragraph, list item and heading to 30% opacity except the one under the mouse or with keyboard focus. Toggle with Alt+F and a popup switch. Use one class on the active element, not inline styles on every node.

3. Reader mode: add lib/Readability.js downloaded from the official https://github.com/mozilla/readability repository, and record its version and license in docs/decisions.md. On Alt+M or a popup button, clone the document, run new Readability(clone).parse(), and show the result in a full-page overlay using the user's current font, size, spacing and theme, with a Close button and Escape to exit. If parse returns null, show "This page cannot be simplified."

4. Local profiles and per-site settings (options page): a list of named profiles (Everyday and Night reading by default) with create, rename, duplicate and delete, and a switch "Use different settings on this site" that saves an override keyed by hostname. Store everything in readeaseSettings through shared/settings.js, with profiles, activeProfile and siteOverrides. The popup shows the active profile and lets me switch it. Add a migration from the Week 1 settings shape with tests.

5. Popup switches for ruler, focus mode and reader mode, all working together, with Week 1 styling unchanged.

Finish with the three lists from Rule Set 1 and a numbered manual test on the five sites, including switching profiles and per-site overrides. Run npm run lint and npm test and show the output. Commit with the message "Week 2: ruler, focus, reader mode, local profiles".
```

## Prompt 3: Week 3, read aloud and backend scaffold

Goal: read aloud works in the extension, and a tested API server with a database starts with one command.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 and 2 are done and committed. Build Week 3. Show me your plan before you write code.

PART A, read aloud in apps/extension (content/tts.js)
1. When the user selects text and presses Alt+S, or clicks a small "Read aloud" button near the selection, speak it with window.speechSynthesis and SpeechSynthesisUtterance.
2. Use the utterance boundary event to wrap the current word in a <mark class="readease-word"> and remove the previous mark. If the browser gives no boundary events, highlight the whole sentence instead.
3. In the popup add a voice select filled from speechSynthesis.getVoices() (listen for voiceschanged), a speed range from 0.5 to 1.5, and Pause, Resume and Stop buttons. Escape also stops. Save voice and speed through shared/settings.js.

PART B, backend scaffold in apps/api
1. package.json with the dependencies from PROJECT_SPEC.md (verify each with npm view first), scripts dev (node --watch src/server.js), start, test (node --test) and migrate.
2. src/config.js: read PORT, DATABASE_URL, DATABASE_SSL (true or false), JWT_SECRET, ALLOWED_ORIGINS and NODE_ENV (DATABASE_URL_TEST is read only by the tests) from the environment and validate them with Zod at startup; fail with a clear message if one is missing. Update .env.example with placeholder values and no real secrets for every variable, including DATABASE_URL_TEST.
3. src/app.js exports buildApp(config, deps) which creates the Fastify instance with helmet, cors limited to ALLOWED_ORIGINS, a global rate limit, and the error plugin. src/server.js starts it. The Fastify logger must redact the authorization header and never log request bodies.
4. src/db/pool.js creates a pg Pool that turns on ssl when DATABASE_SSL is true (Neon and Supabase need it; check node-postgres.com for the exact option). src/db/migrate.js applies the numbered .sql files in src/db/migrations in order inside a transaction and records them in a schema_migrations table, skipping ones already applied.
5. Write migrations 001 to 007, one per table in PROJECT_SPEC.md (users, refresh_tokens, profiles, saved_words, api_cache, study_consents, study_ratings), with primary keys, foreign keys with ON DELETE CASCADE where data belongs to a user, unique constraints and the indexes you need, using uuid ids with gen_random_uuid().
6. GET /v1/health returns { status: "ok", database: "up" } after running SELECT 1, and a 503 with { error: { code, message } } if the database is down.
7. Tests with node:test: config validation (missing and valid values), health route with a working database, health route with a failing database (inject a fake pool), and migrate applying files in order. Tests that need Postgres use DATABASE_URL_TEST (the Neon test branch): each run creates a uniquely named schema, runs the migrations inside it and drops it at the end, and the tests are skipped with a clear message when DATABASE_URL_TEST is not set. They run in GitHub Actions on every push with the secret set in the repository settings.
8. Start docs/openapi.yaml with the health route, and docs/architecture.md with a short description of the layers.

9. Deploy to Render now, not in Week 8. Write docs/deployment.md with the exact values to type into Render's settings page: connect the GitHub repo, build command npm ci, and a start command that runs npm run migrate -w apps/api and then npm run start -w apps/api. List the environment variables to set in Render and where to find the Neon main-branch connection string. The service redeploys on every push. Check each setting against Render's current documentation and tell me anything you could not confirm.

Finish with the three lists from Rule Set 1. Give me a numbered manual test: push to GitHub, wait for Render to deploy (the migrations run in its start command), open my Render URL followed by /v1/health, then read a paragraph aloud on Wikipedia in the extension. Run npm run lint and npm test and show the output (database tests run in GitHub Actions, so also show me where to read that result). Commit read aloud and the backend scaffold as two separate commits with the messages "Week 3: read aloud" and "Week 3: api scaffold, migrations and health route".
```

## Prompt 4: Week 4, word and writing API with shared cache

Goal: the API returns a full word card, a summary, writing checks and translations, serves repeats from the database cache, and has tests for every route.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 to 3 are done and committed. Build Week 4 in apps/api. Show me your plan before you write code.

Step 1, real samples first (Rule Set 1 item 2). Write scripts/test-apis.mjs, a Node script with no dependencies that calls each outside API once with the word "reading" (LanguageTool with the text "I has a apple", MyMemory with "reading" from en to hi, Simple Wikipedia with the title "Reading"), saves each real JSON response to docs/api-samples/<api-name>.json, and prints OK or FAILED with the HTTP status. Run it and show me the output. Build every service below from those saved files. If a service fails or its shape differs from the spec, tell me before continuing.

Step 2, services in src/services, one file per outside API (dictionary.js, datamuse.js, wiki.js, arasaac.js, languagetool.js, translate.js). Each exports one or two small functions that call fetch with a 6 second AbortController timeout, check response.ok, and return a clean object. They never throw raw errors: on failure they throw a typed UpstreamError that the error plugin turns into a 502 with code "UPSTREAM_UNAVAILABLE". Clean objects: dictionary { phonetic, audioUrl, meanings: [{ partOfSpeech, definition, example }] } (max 3 meanings); datamuse synonyms (max 8 words), syllables { count, parts } and frequency; wiki { title, extract, thumbnail }; arasaac { imageUrl }; languagetool [{ offset, length, message, replacements (max 3) }]; translate { translatedText }.

Step 3, cache. Write src/services/cache.js with getOrFetch(key, apiName, ttlSeconds, fetcher) that reads api_cache, returns the payload if expires_at is in the future, otherwise calls fetcher, upserts the row and returns the result. Use a 30 day TTL for words, summaries and pictograms, and a 1 day TTL for translations. Writing checks are never cached. Cache keys are the api name plus the lowercase trimmed query. Concurrent identical requests must share one fetch (keep an in-memory map of pending promises). Add a daily cleanup that deletes expired rows.

Step 4, routes with Zod validation. GET /v1/words/:word (letters, apostrophe and hyphen only, 1 to 40 characters) runs the dictionary, datamuse and arasaac lookups in parallel with Promise.allSettled and returns { word, syllables, phonetic, audioUrl, meanings, synonyms, frequency, pictogramUrl } where any part that failed is null and listed in a "missing" array. Return 404 only if the dictionary has no entry and nothing else was found. GET /v1/summary/:title (1 to 100 characters). POST /v1/writing/check with { text } of 1 to 2000 characters and language en-US. POST /v1/translate with { text (1 to 500 characters), target } where target is one of hi, es, fr, de, ar.

Step 5, rate limits. Anonymous requests: 60 per minute per IP. Add the setting as config values with sensible defaults, and return a 429 with code "RATE_LIMITED" and a Retry-After header.

Step 6, tests with node:test and fake service functions injected through buildApp (no real network calls in tests): each route returns the right shape using the saved samples, validation errors return 400, one failing upstream gives a partial word card, a repeated word calls the fetcher only once, expired cache entries are refreshed, and the rate limit returns 429. Add every route to docs/openapi.yaml.

Finish with the three lists from Rule Set 1 and a numbered manual test with curl commands for each route. Run npm run lint and npm test and show the output. Commit with the message "Week 4: word, summary, writing and translate routes with cache".
```

## Prompt 5: Week 5, accounts and cloud profile sync

Goal: register, sign in, and keep profiles in sync between the extension and the server, while the extension still works signed out.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 to 4 are done and committed. Build Week 5. Show me your plan before you write code.

PART A, API auth in apps/api
1. plugins/auth.js: a Fastify decorator authenticate that reads the Authorization Bearer header, verifies the JWT with JWT_SECRET (15 minute expiry, claims sub and iat only), and sets request.user = { id }. Return 401 with code "UNAUTHENTICATED" otherwise. Add an optionalAuthenticate for routes that work signed out.
2. routes/auth.js with Zod validation: POST /v1/auth/register { email, password } (valid email, password 10 to 128 characters; hash with argon2id; return 409 with code "EMAIL_TAKEN" for duplicates; lowercase the email); POST /v1/auth/login (same generic 401 "Email or password is incorrect." for unknown email and wrong password, and still hash-compare a dummy value for unknown emails to keep timing similar); POST /v1/auth/refresh; POST /v1/auth/logout.
3. Refresh tokens: 32 random bytes encoded as base64url, stored only as a SHA-256 hash in refresh_tokens with a 30 day expiry. On refresh, revoke the used token and issue a new pair. If a revoked token is presented again, revoke every refresh token of that user and return 401 with code "TOKEN_REUSED".
4. Stricter rate limit on register, login and refresh: 10 per minute per IP.
5. routes/profiles.js: GET /v1/profiles, POST /v1/profiles, PUT /v1/profiles/:id, DELETE /v1/profiles/:id, all authenticated and scoped to request.user.id (a user can never read or change another user's row; return 404, not 403, for other people's ids). The body is { name (1 to 40 characters), settings (an object validated by a Zod schema in packages/contracts that matches the extension's settings shape), isActive }. Use updated_at for last-write-wins conflict handling and return it in every response.
6. Tests: register, duplicate email, login success and failure, expired and tampered tokens, refresh rotation, refresh reuse revokes all tokens, profile CRUD, and a test proving user A cannot touch user B's profile. Update docs/openapi.yaml.

PART B, extension sign-in and sync in apps/extension
1. background/api-client.js: a small fetch wrapper that attaches the access token, refreshes it once on a 401, and returns { ok, data, error } objects without throwing. The API base URL comes from one constant in shared/constants.js and is my Render API URL (use the clearly marked placeholder https://readease-api.example until I give you the real one), with a note in docs/decisions.md on where to change it. Add the API host to host_permissions.
2. Tokens are saved only in chrome.storage.local, never in sync and never in the page.
3. Options page: a "Sign in" section with email and password fields, Sign in, Create account and Sign out buttons, and plain error messages from the API.
4. background/sync.js: when signed in, pull profiles on startup and every 15 minutes, push local profile changes within 5 seconds after they happen, and resolve conflicts by the newest updated_at. When signed out, or when the server is unreachable, everything keeps working from local storage and sync retries later.
5. Tests for sync conflict resolution and for the api-client refresh logic using fake fetch functions.

Finish with the three lists from Rule Set 1 and a numbered manual test: create an account in the options page, create a profile, load the extension in a second Chrome profile, sign in and confirm the profile appears; stop the API and confirm styling still works. Run npm run lint and npm test and show the output. Commit API and extension separately with the messages "Week 5: accounts and profiles api" and "Week 5: extension sign-in and profile sync".
```

## Prompt 6: Week 6, word card, hard words, writing helper

Goal: the extension uses the API for word cards, hard-word highlighting and writing checks, with a local cache so repeats work offline.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 to 5 are done and committed. Build Week 6 in apps/extension, and in apps/api only the small wordlist routes in item 6. Show me your plan before you write code.

1. Local cache: background/api-client.js gets a small cache for word cards in chrome.storage.local, keyed by the lowercase word, with a 30 day expiry and at most 1000 entries (delete the oldest first). A word that is cached is returned without any network call, which makes repeat lookups work offline. Only this file touches that cache. Add tests with a fake storage object.

2. Message types in shared/constants.js and handlers in the service worker for WORD_CARD, SUMMARY, WRITING_CHECK, TRANSLATE and SAVE_WORD. Content scripts only send messages and never call the network.

3. Word card (content/wordcard.js): on double-click of a word (ignore inputs, textareas and contenteditable), show a small card next to the word inside a Shadow DOM so page CSS cannot change it. Use the tokens from shared/tokens.css. Show a loading state, then the word split into syllables with middle dots (for example re·ad·ing), the phonetic spelling, a Listen button (play audioUrl, or fall back to speechSynthesis), up to three meanings with part of speech, up to 6 synonym chips that open their own card, the pictogram with alt text, a Save word button when signed in, and a Close button. Escape closes it, focus moves into the card when it opens and back to the page when it closes. If the API returns missing parts or an error, show a short message for that part only, for example "Pictogram is not available right now."

4. Context menu "Explain simply with ReadEase": a single word opens the word card; a longer selection calls the summary route and shows the extract, or "No simple summary found."

5. Hard-word highlighting: a popup switch. When on, use IntersectionObserver to process only paragraphs on screen, in batches, and underline with a dotted line words of 7 or more letters whose frequency from the word card is below 1 per million. Cap new lookups at 100 per page, skip words already cached, and open the word card on click. Make sure it never blocks scrolling.

6. API addition for saved words: GET /v1/wordlist, POST /v1/wordlist { word (1 to 40 characters), definition (up to 300 characters) } and DELETE /v1/wordlist/:id, authenticated and scoped to the user, with tests including the cross-user case, and the routes added to docs/openapi.yaml.

7. Writing helper (content/writing.js): when a textarea or a text input wider than 200 px is focused, show a small "Check my writing" button. Only when clicked, send at most 2000 characters of that field to WRITING_CHECK (never from password, email or credit-card fields). Show the issues in a Shadow DOM panel with the message, the highlighted words and up to 3 replacement buttons that apply the fix to the field, plus Ignore and Close buttons.

8. Translate: add a language select (Hindi, Spanish, French, German, Arabic) and a Translate button to the word card using TRANSLATE.

Finish with the three lists from Rule Set 1 and a numbered manual test: double-click five words on Wikipedia, repeat one with DevTools set to Offline, use the context menu on a word and a sentence, turn on hard-word highlighting and scroll, check a sentence in a textarea, and save a word while signed in. Run npm run lint and npm test and show the output. Commit with the message "Week 6: word card, hard words, writing helper and saved words".
```

## Prompt 7: Week 7, web dashboard

Goal: manage your account, profiles and saved words from a plain, readable website.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 to 6 are done and committed. Build Week 7 in apps/web, plus the account routes in apps/api. Show me your plan before you write code.

PART A, API: GET /v1/account/export returns one JSON file with the user's email, created date, profiles and saved words (never password hashes or token hashes); DELETE /v1/account requires the password in the body, deletes the user and, through ON DELETE CASCADE, all their rows, revokes all tokens, and returns 204. Add tests including that deletion removes profiles, saved words and refresh tokens, and update docs/openapi.yaml.

PART B, web app (React, Vite, React Router, plain CSS using src/styles/tokens.css, no UI library, no CSS framework):
1. src/api/client.js: a fetch wrapper with the access token kept in memory and the refresh token in an httpOnly-safe storage choice you explain in docs/decisions.md (if you use localStorage for the refresh token, say clearly that this is a trade-off and why). It refreshes once on a 401 and returns { ok, data, error }.
2. Pages: Sign in and Create account (one page with two forms), Profiles, Saved words, Account. A text sidebar with these links and a Sign out link. No landing page: signed-out users see the sign-in page.
3. Profiles page: a table of profiles with name, active marker and last updated; buttons to create, rename, duplicate, delete and set active; a form to edit font, size, letter spacing, word spacing, line height and theme, with a live preview paragraph that uses the same CSS rules as the extension.
4. Saved words page: a table with word, definition and date, a remove button, and a text filter.
5. Account page: shows the email, a Download my data button (calls export and saves the JSON file), and a Delete my account form that asks for the password and a typed confirmation of the word DELETE.
6. Every form has labels, inline error messages from the API, a disabled submit button while sending, keyboard support and visible focus. Respect Rule Set 2 completely: no hero, no cards grid, no gradients, no icons beyond simple text.
7. Tests with Vitest and React Testing Library for the API client refresh logic, the sign-in form and the delete-account confirmation. Add one Playwright test that registers a user, creates a profile and signs out, run in GitHub Actions against the deployed Render API and Vercel dashboard (their URLs come from repository variables) using a throwaway email address, with a script test:e2e at the root.
8. Set the dashboard origin in ALLOWED_ORIGINS in .env.example and confirm CORS works from it. Read the API base URL from import.meta.env.VITE_API_URL and add apps/web/.env.example with the placeholder https://your-api.onrender.com; never put a secret in a VITE_ variable, because the browser can read it.

Finish with the three lists from Rule Set 1 and a numbered manual test: sign in on the dashboard, edit a profile and see it appear in the extension after sync, save a word in the extension and see it in the dashboard, download my data, delete the account. Run npm run lint and npm test and show the output. Commit API and web separately with the messages "Week 7: account export and delete" and "Week 7: web dashboard".
```

## Prompt 8: Week 8, study ratings, security, deployment, release

Goal: a finished project that runs on free hosting, with clear documentation.

```
Read PROJECT_SPEC.md and the rules file first and follow all three rule sets. Weeks 1 to 7 are done and committed. Build Week 8. Show me your plan before you write code.

1. Study (opt-in research): POST /v1/study/consent { consent: boolean } records consent or withdrawal in study_consents. POST /v1/study/ratings { font, theme, comfortScore (integer 1 to 5), readingSeconds (integer 1 to 3600) } requires current consent, and stores the row in study_ratings with a random anonymous_id generated by the server and NO user id, so a rating can never be linked to an account. Add tests including that a rating without consent returns 403 and that the table has no user reference. In the extension options page add a clearly worded optional "Help the reading study" section that explains exactly what is sent, with a consent switch (off by default) and a short rating form (comfort 1 to 5) shown only after consent. Add a short plain description of the study to PRIVACY.md.

2. Security pass. Check each item, fix what fails, and write the result of each in docs/security-checklist.md with the command or test that proves it: passwords hashed with argon2id; no secret in the repository (run git grep for JWT_SECRET and password values); every route validates input; every SQL query is parameterized (search for string-built SQL); CORS only allows the configured origins; rate limits exist on anonymous, auth and per-user paths; the logger redacts authorization and does not log bodies; error responses never include stack traces in production; npm audit shows no high or critical issues in the apps' dependencies (list any you cannot fix); extension permissions are all used and host_permissions lists only the API host.

3. Deployment polish. The API has been on Render since Week 3. Finish docs/deployment.md: add the Vercel steps for apps/web (root directory, build command, output directory and VITE_API_URL), list every environment variable with its meaning, where it is set (Render, Vercel or GitHub Actions) and its value format (including DATABASE_SSL, DATABASE_URL_TEST and VITE_API_URL), explain that migrations run in Render's start command, show how to point the extension and the dashboard at the production API URL, give steps for a free uptime monitor that calls /v1/health every 10 minutes to keep the API awake, and state that free tiers sleep when idle so the first request can be slow. Do not invent hosting limits or prices; tell me to check each provider's current free-tier page, and check every setting you tell me to type against that provider's current documentation.

4. Extension release. Add scripts/package-extension.mjs that creates readease-extension.zip containing only the files the extension needs (manifest.json, background, content, popup, options, lib, assets, shared). Add browser_specific_settings for Firefox using the extension id I write in docs/decisions.md under the heading "Firefox id" (if that heading is missing, stop and ask me for the id), and a README section on loading the extension in Chrome, Edge and Firefox (about:debugging). Run a final accessibility check of the popup, options page, word card, writing panel and dashboard (focus outlines, labels, tab order, contrast, 200 percent zoom) and write fixes and results in AUDIT.md.

5. Documentation. Write README.md with a short description, a feature list, an architecture diagram in plain text, setup steps for the hosted services (Neon, Render, Vercel) with no local servers, how tests run in CI, how to deploy, and known limits (Google Docs and other canvas apps cannot be restyled; some sites resist styling; free API limits). Write PRIVACY.md in plain language that states exactly what is sent to the server, what is stored, how long, how to export and delete data, and that no analytics are used. Add credits and licenses for Mozilla Readability, Free Dictionary API, Datamuse, Wikipedia, ARASAAC, LanguageTool, MyMemory, OpenDyslexic, Lexend and Atkinson Hyperlegible, and an MIT LICENSE with the year 2026. List the screenshots I should capture for store listings.

6. Final check: run npm run lint, npm test, npm run test:e2e and npm audit, and show real output. Make sure docs/architecture.md and docs/openapi.yaml match the code.

Finish with the three lists from Rule Set 1. Commit in separate commits with the messages "Week 8: opt-in study", "Week 8: security checklist", "Week 8: deployment files", "Week 8: release scripts and docs".
```

## Review checklist, deployment and risks

**Before every commit**

- [ ] npm run lint and npm test pass, and you saw the real output, not the agent's summary. Database tests run in GitHub Actions, so also check that the Actions run is green.

- [ ] You tested the phase by hand using the agent's manual test.

- [ ] The agent's NOT VERIFIED list is empty, or you verified each item yourself.

- [ ] git diff shows only the files the agent said it changed, and no new folder outside PROJECT_SPEC.md.

- [ ] No .env, token or password is in the diff.

- [ ] You can explain what each new file does. If you can't, ask the agent to explain it before you commit.

**Deployment order**

1.  Use the Neon main branch for the deployed API. Migrations run automatically each time Render starts the API, so you never run them by hand.

2.  Check /v1/health on the Render URL after every push, and add a free uptime monitor that calls it every 10 minutes.

3.  Deploy the dashboard on Vercel with VITE_API_URL set to the production API URL.

4.  Set ALLOWED_ORIGINS to the dashboard URL, then set the production API URL in the extension's shared/constants.js file (it has no build step), reload it and test everything end to end.

5.  Submit the extension to Firefox Add-ons and Edge Add-ons (free). The Chrome Web Store charges \$5 once; skip it to keep everything free.

**Risks**

| Risk                                                            | Plan                                                                                                                                                                                             |
|-----------------------------------------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Free API server sleeps, so the first request is slow            | Show a loading state, keep the local cache, ping /v1/health with a free uptime monitor, and make core features independent of the server                                                         |
| A free outside API changes or rate-limits                       | Shared cache, saved samples with tests, and partial word cards instead of errors                                                                                                                 |
| Agent writes code that looks right but fails                    | Rule Set 1, manual tests, and reading every diff                                                                                                                                                 |
| Storing accounts creates privacy duties                         | Minimal data, export and delete, no body logging, plain PRIVACY.md                                                                                                                               |
| Sites resist styling (shadow DOM, canvas apps like Google Docs) | List as known limits and offer reader mode                                                                                                                                                       |
| Scope grows too large                                           | Cut study ratings, then translate, then hard-word highlighting, in that order                                                                                                                    |
| Free database or host changes its limits or pauses a project    | Read the free-tier pages in Week 1 and again before Week 8. DATABASE_URL is the only database setting, so you can move between Neon and Supabase in minutes, and the migrations stay in the repo |
| Weeks 3 and 6 are the heaviest                                  | Run each as two prompts (Part A and Part B for Week 3; items 1 to 5 and 6 to 8 for Week 6), then use the cut order if you still fall behind                                                      |
| A secret leaks through git                                      | Commit only .env.example, keep JWT_SECRET only in Render, run the git grep check in Week 8, and make a new JWT_SECRET if it ever leaks                                                           |
| Everything runs in the cloud, so feedback is slower | Each push redeploys the API on Render, which takes a minute or two. Keep changes small, let CI run the unit tests first, and test one route at a time |
