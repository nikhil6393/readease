# ReadEase

ReadEase is a free Manifest V3 browser extension, REST API, and web dashboard that makes web pages easier to read for people with dyslexia. Core reading features work completely offline without an account or server.

## Features

- **Offline reading controls:** Font selection (`OpenDyslexic`, `Lexend`, `Atkinson Hyperlegible`, or site default), font size, letter spacing, word spacing, line height, and color themes (`Cream`, `Pastel blue`, `Pastel yellow`, `Dark`, `Custom`).
- **Reading aids:** Mouse-following reading ruler (`Alt+R`), paragraph/heading focus mode (`Alt+F`), distraction-free Reader mode (`Alt+M` via Mozilla Readability.js), and read aloud (`Alt+S` via `speechSynthesis` with word highlighting).
- **Profiles & site overrides:** Local named profiles with per-hostname overrides, plus optional cloud sync when signed in.
- **Word card & summaries:** Double-click a word for syllables, phonetics, audio, meanings, simpler synonyms, an ARASAAC pictogram, and translation, or right-click selected text for **Explain simply with ReadEase**.
- **Hard-word highlighting & writing helper:** Optional dotted underlines on rare 7+ letter words and click-only grammar/spelling suggestions in text fields.
- **Web dashboard:** Manage profiles with a live preview, filter saved words, export your data as JSON, or delete your account.

## Architecture

```text
Extension (apps/extension) ----HTTPS----> Fastify API (apps/api) ----> Neon Postgres
  - Offline styling, ruler,                 - Auth (argon2id + JWT)     - users, refresh_tokens
    focus, Reader mode, TTS                 - Cloud profiles & words    - profiles, saved_words
  - Local 1000-word cache                   - Shared API cache          - api_cache (30d / 1d TTL)
                                            - Opt-in anonymous study    - study_consents, study_ratings
Web Dashboard (apps/web)   ----HTTPS---->         |
  - React + Vite + Router                         v
                                           6 Keyless Public APIs
                                           (Free Dictionary, Datamuse, Simple Wikipedia,
                                            ARASAAC, LanguageTool, MyMemory)
```

## Loading the Extension

- **Chrome / Microsoft Edge:** Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `apps/extension` (update `API_BASE_URL` in `apps/extension/shared/constants.js` and `host_permissions` in `apps/extension/manifest.json` if pointing at your own API).
- **Firefox (`115.0+`):** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `apps/extension/manifest.json`.
- **Packaging for store submission:** Run `node scripts/package-extension.mjs` to build `readease-extension.zip` containing only runtime extension files.

## Cloud Setup, CI, and Deployment

Everything runs in the cloud with no Docker or local database required (see [docs/deployment.md](docs/deployment.md)):

1. **Database (Neon):** Create `main` and `test` branches; set `DATABASE_URL` in Render and `DATABASE_URL_TEST` in GitHub Actions secrets.
2. **API (Render):** Connect the repo with build `npm ci` and start `npm run migrate -w apps/api && npm run start -w apps/api`.
3. **Dashboard (Vercel):** Deploy `apps/web` (`npm run build`, output `dist`) with `VITE_API_URL` pointing to Render.
4. **CI (GitHub Actions):** `.github/workflows/ci.yml` runs `npm ci`, `npm run lint`, `npm test` (API `node:test`, extension `node:test`, and dashboard Vitest), `vite build`, and optional Playwright E2E (`npm run test:e2e`) when `PLAYWRIGHT_BASE_URL` is set.

## Privacy & Known Limits

- **Privacy:** Full page content is never sent to any server; see [PRIVACY.md](PRIVACY.md).
- **Known limits:** Canvas-based apps (such as Google Docs) cannot be restyled with CSS. Some sites using closed Shadow DOM or strict inline styles may resist styling; use Reader mode (`Alt+M`) on article pages. Free upstream APIs enforce rate limits and may be temporarily unavailable.

## Store Listing Screenshots to Capture

1. Extension popup on Wikipedia (`Before` and `After` restyling)
2. Shadow DOM word card with meanings, synonyms, and pictogram
3. Reader mode overlay (`Alt+M`)
4. Web dashboard Profiles page with live preview

## Credits and Licenses

- **Mozilla Readability.js** (`0.6.0`) — Apache-2.0 License (`github.com/mozilla/readability`)
- **Lexend**, **Atkinson Hyperlegible**, **OpenDyslexic** — SIL Open Font License 1.1
- **Free Dictionary API** (`dictionaryapi.dev`), **Datamuse** (`datamuse.com/api`), **Simple Wikipedia REST API** (`simple.wikipedia.org`), **ARASAAC** (`arasaac.org`, CC BY-NC-SA), **LanguageTool** (`languagetool.org`), **MyMemory** (`mymemory.translated.net`)
- **ReadEase** — MIT License (2026), see [LICENSE](LICENSE)
