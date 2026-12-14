# ReadEase Architecture

## Layers

1. **Shared Contracts (`packages/contracts`)**
   - Shared route path constants and strict Zod schemas imported by `apps/api` and `apps/web` (mirrored in `apps/extension/shared/constants.js` and verified by `apps/extension/tests/sync.test.js`).

2. **Extension (`apps/extension`)**
   - **Shared (`shared/`):** Classic scripts attached to `globalThis.ReadEase` (`constants.js`, `defaults.js`, `settings.js`, `messages.js`) plus `tokens.css`. Only `settings.js` writes `chrome.storage.sync`.
   - **Content scripts (`content/`):** `ruler.js`, `focus.js`, `tts.js`, `wordcard.js`, `hardwords.js`, `writing.js`, and `content.js` (plus `lib/Readability.js`) provide offline reading aids and Shadow DOM panels for word cards and writing checks.
   - **Background (`background/`):** `service-worker.js`, `api-client.js` (token refresh + 1000-entry offline word cache), and `sync.js` (last-write-wins profile sync).
   - **UI (`popup/`, `options/`):** ES modules using `tokens.css` for settings, profiles, account sign-in, and opt-in study ratings.

3. **Backend API (`apps/api`)**
   - **Configuration (`src/config.js`):** Zod-validated environment configuration.
   - **Server & Plugins (`src/server.js`, `src/app.js`, `src/plugins/`):** Fastify with `@fastify/helmet`, origin-restricted `@fastify/cors`, `@fastify/rate-limit`, JWT `authenticate`/`optionalAuthenticate` decorators (`auth.js`), authorization header redaction, and unified `{ error: { code, message } }` handler (`errors.js`).
   - **Routes (`src/routes/`):** `health.js`, `auth.js`, `profiles.js`, `wordlist.js`, `account.js`, `study.js`, `words.js`, `writing.js`.
   - **Services (`src/services/`):** `auth.js`, `cache.js` (single-flight PostgreSQL `api_cache`), `http.js`, and the 6 outside API clients (`dictionary.js`, `datamuse.js`, `wiki.js`, `arasaac.js`, `languagetool.js`, `translate.js`).
   - **Database (`src/db/`):** `pool.js`, `migrate.js`, `migrations/001`–`008`, and parameterized repositories (`auth-repo.js`, `profiles-repo.js`, `wordlist-repo.js`, `account-repo.js`, `study-repo.js`).

4. **Web Dashboard (`apps/web`)**
   - React + Vite + React Router app (`src/api/client.js`, `components/`, `pages/`, `styles/tokens.css`, `styles/app.css`) with Vitest unit tests and a Playwright E2E spec.
