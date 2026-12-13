# ReadEase Architecture

## Layers

1. **Extension (`apps/extension`)**
   - **Shared (`shared/`):** Classic scripts attached to `globalThis.ReadEase` (`constants.js`, `defaults.js`, `settings.js`, `messages.js`) plus design tokens (`tokens.css`). Only `settings.js` accesses `chrome.storage.sync`.
   - **Content scripts (`content/`):** `ruler.js`, `focus.js`, `tts.js`, and `content.js` (plus `lib/Readability.js`) apply styling, reading aids, Reader mode, and speech synthesis offline with no server dependency.
   - **UI (`popup/`, `options/`):** ES modules loading shared scripts via side-effect imports.
   - **Service worker (`background/service-worker.js`):** Initializes default settings on install.

2. **Backend API (`apps/api`)**
   - **Configuration (`src/config.js`):** Validates environment variables at startup with Zod.
   - **Server & App (`src/server.js`, `src/app.js`):** Builds the Fastify instance with `@fastify/helmet`, origin-restricted `@fastify/cors`, `@fastify/rate-limit`, authorization header redaction in the logger, and the error handler (`src/plugins/errors.js`).
   - **Routes (`src/routes/`):** Parse input and return responses; currently includes `GET /v1/health`.
   - **Database (`src/db/`):** PostgreSQL `pg.Pool` (`pool.js`) with SSL support and transactional numbered SQL migrations (`migrate.js`, `migrations/001`–`007`).
