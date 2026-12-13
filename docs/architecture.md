# ReadEase Architecture

## Layers

1. **Shared Contracts (`packages/contracts`)**
   - Shared route path constants and Zod validation schemas imported by the API (and later the web dashboard).

2. **Extension (`apps/extension`)**
   - **Shared (`shared/`):** Classic scripts attached to `globalThis.ReadEase` (`constants.js`, `defaults.js`, `settings.js`, `messages.js`) plus design tokens (`tokens.css`). Only `settings.js` accesses `chrome.storage.sync`.
   - **Content scripts (`content/`):** `ruler.js`, `focus.js`, `tts.js`, and `content.js` (plus `lib/Readability.js`) apply styling, reading aids, Reader mode, and speech synthesis offline with no server dependency.
   - **UI (`popup/`, `options/`):** ES modules loading shared scripts via side-effect imports.
   - **Service worker (`background/service-worker.js`):** Initializes default settings on install.

3. **Backend API (`apps/api`)**
   - **Configuration (`src/config.js`):** Validates environment variables at startup with Zod.
   - **Server & App (`src/server.js`, `src/app.js`):** Builds the Fastify instance with `@fastify/helmet`, origin-restricted `@fastify/cors`, `@fastify/rate-limit`, authorization header redaction in the logger, and `src/plugins/errors.js`.
   - **Routes (`src/routes/`):** `health.js`, `words.js`, and `writing.js` parse validated inputs and delegate to services.
   - **Services (`src/services/`):** Shared `http.js` timeout wrapper, PostgreSQL single-flight `cache.js`, and outside API clients (`dictionary.js`, `datamuse.js`, `wiki.js`, `arasaac.js`, `languagetool.js`, `translate.js`).
   - **Database (`src/db/`):** PostgreSQL `pg.Pool` (`pool.js`) with SSL support and transactional numbered SQL migrations (`migrate.js`, `migrations/001`–`007`).
