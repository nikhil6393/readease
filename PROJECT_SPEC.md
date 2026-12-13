# ReadEase Project Specification

## Goal

Restyle any web page for easier reading, read text aloud, look up words, and sync reading profiles through an account. The extension must keep working offline and signed out for its core features.

## Tech

- **Runtime:** Node.js 20, JavaScript ES modules everywhere (no TypeScript).
- **Extension:** Manifest V3, plain JavaScript, HTML, and CSS; no framework, no bundler, no build step.
- **API:** Fastify, Zod, PostgreSQL through the `pg` package with plain SQL migrations, `argon2` for password hashing, `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, `jsonwebtoken`.
- **Web:** React, Vite, React Router, plain CSS.
- **Tests:** `node:test` for API and extension logic, Vitest for web, Playwright for one end-to-end flow.
- **Quality:** ESLint, Prettier, GitHub Actions.
- **Database and hosting (free, no paid keys):** Neon Postgres with two branches (`main` and `test`), Render free web service (API), Vercel Hobby (dashboard), GitHub Actions (CI). Nothing runs locally: no Docker, no docker-compose, and no localhost servers.

## Repository layout

```text
readease/
  package.json              workspaces ("apps/*", "packages/*"), shared scripts (dev, lint, format, test)
  .github/workflows/ci.yml  lint and test on every push
  PROJECT_SPEC.md
  CONTRIBUTING.md
  AGENTS.md                 agent workspace rules (recorded in docs/decisions.md)
  README.md
  PRIVACY.md
  LICENSE
  .editorconfig
  .gitignore
  eslint.config.js
  .prettierrc
  .env.example
  docs/
    architecture.md
    decisions.md
    api-samples/
    openapi.yaml
  packages/
    contracts/              shared route paths and Zod schemas used by api and web
  apps/
    extension/
      manifest.json
      background/
        service-worker.js
        api-client.js
        sync.js
      content/
        content.js
        content.css
        ruler.js
        focus.js
        tts.js
        wordcard.js
        writing.js
      popup/
      options/
      lib/
        Readability.js
      assets/
        fonts/
        icons/
      shared/
        tokens.css
        constants.js
        defaults.js
        settings.js
        messages.js
      tests/
    api/
      src/
        server.js
        app.js
        config.js
        routes/
        services/
        db/
          pool.js
          migrate.js
          migrations/
        plugins/
      tests/
    web/
      index.html
      vite.config.js
      src/
        main.jsx
        App.jsx
        pages/
        components/
        api/
        styles/
          tokens.css
      tests/
  scripts/
    test-apis.mjs
    package-extension.mjs
```

## Extension features (offline, no server)

- Font family (Default, OpenDyslexic, Lexend, Atkinson Hyperlegible), font size, letter spacing, word spacing, and line height controls
- Color themes (cream, pastel blue, pastel yellow, dark, custom)
- Reading ruler
- Focus mode
- Reader mode using Mozilla Readability.js
- Read aloud with `window.speechSynthesis` and word highlighting
- Local profiles and per-site overrides

## Backend features

- Accounts (register, login, refresh, logout)
- Cloud profile sync
- Word card endpoint
- Simple Wikipedia summary
- Writing check
- Translate
- Saved word list
- Opt-in anonymous study ratings
- Account export and delete

## Outside APIs

All outside APIs are free and keyless, called ONLY from `apps/api/src/services`, and cached in the `api_cache` table. The extension never calls these directly:

- **Free Dictionary:** `https://api.dictionaryapi.dev/api/v2/entries/en/{word}`
- **Datamuse:** `https://api.datamuse.com/words`
- **Simple Wikipedia:** `https://simple.wikipedia.org/api/rest_v1/page/summary/{title}`
- **ARASAAC:** `https://api.arasaac.org/v1/pictograms/en/search/{word}`
- **LanguageTool:** `https://api.languagetool.org/v2/check`
- **MyMemory:** `https://api.mymemory.translated.net/get`

## Database tables

Each table is created by a numbered SQL file in `apps/api/src/db/migrations`:

- `users`
- `refresh_tokens`
- `profiles`
- `saved_words`
- `api_cache`
- `study_consents`
- `study_ratings`

## API routes under `/v1`

- `GET /v1/health`
- `POST /v1/auth/register`, `POST /v1/auth/login`, `POST /v1/auth/refresh`, `POST /v1/auth/logout`
- `GET /v1/words/:word`
- `GET /v1/summary/:title`
- `POST /v1/writing/check`
- `POST /v1/translate`
- `GET /v1/profiles`, `POST /v1/profiles`, `PUT /v1/profiles/:id`, `DELETE /v1/profiles/:id`
- `GET /v1/wordlist`, `POST /v1/wordlist`, `DELETE /v1/wordlist/:id`
- `POST /v1/study/consent`, `POST /v1/study/ratings`
- `GET /v1/account/export`, `DELETE /v1/account`

## Privacy

- The extension sends only the selected word, or the text the user clicked "Check my writing" on (at most 2000 characters), never page content.
- The server never logs request bodies.
- No analytics or tracking anywhere.
