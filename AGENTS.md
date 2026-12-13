# ReadEase Agent Rules

Always read `PROJECT_SPEC.md` and `CONTRIBUTING.md` before writing or modifying code. Keep code simple, readable, and well commented for a second-year B.Tech student.

## Rule Set 1: Strict Anti-Hallucination

1. Never invent an API, endpoint, JSON field, browser extension method, manifest key, npm package, library function, or file URL. If you are not sure it exists, write `"UNSURE"` and check the official documentation (`developer.chrome.com/docs/extensions`, `developer.mozilla.org`, `fastify.dev`, `node-postgres.com`, `react.dev`, `vite.dev`, or the API's own docs page) or run it and look at the real result.
2. Before writing code for an outside API, call the endpoint with `curl` or a Node script, save one real response in `docs/api-samples/<api-name>.json`, and write the code from that real response, not from memory.
3. Before adding an npm package, run `npm view <package> version` to confirm it exists, and tell the user why it is needed.
4. Never claim a test passed, a page worked, or code ran unless you actually ran it in this session. Paste the command and its real output. If you could not run it, write `"NOT VERIFIED"` and tell the user exactly how to verify it.
5. Never invent download links. Fonts and libraries (`Readability.js`, `Lexend`, `Atkinson Hyperlegible`, `OpenDyslexic`) must come from their official GitHub release or Google Fonts page. If you cannot download a file, stop and tell the user; do not create a fake or empty placeholder.
6. No placeholder code, no TODO stubs, no functions that return fake data. Anything marked done must work.
7. For every non-obvious browser, Fastify, or database call, add a one-line comment with the documentation URL it comes from.
8. End every task with three lists: **VERIFIED** (with evidence), **NOT VERIFIED** (with how to check), and **ASSUMPTIONS I MADE**.
9. If a request conflicts with `PROJECT_SPEC.md` or is technically impossible, say so before coding.

## Rule Set 2: UI That Does Not Look AI-Generated

1. Keep `apps/extension/shared/tokens.css` and `apps/web/src/styles/tokens.css` with identical values and use only those values: one accent color `#1F5FBF`; text `#1A1A1A` on background `#FAF6EC`; border `#D8D2C2`; spacing scale `4`, `8`, `12`, `16`, `24`, `32` px; border radius `4` px; font stack `"Lexend", system-ui, sans-serif`; type sizes `14`, `16`, `20`, `28` px.
2. Forbidden: gradients, glassmorphism, shadows heavier than a 1px border, purple or neon colors, emoji or sparkle icons, decorative animation, hero sections, icon-on-top feature card grids, pill buttons everywhere, centered marketing headings, and words like "seamless", "powerful", "unlock", or "supercharge".
3. Use native controls (`button`, `input`, `select`, `label`, `input type="range"`, `input type="checkbox"`) with light styling. Left-align all text. Labels are plain sentence-case nouns and verbs, for example `"Letter spacing"`, `"Reset"`, `"Read aloud"`, `"Sign in"`.
4. The popup is a stacked list of labeled rows with thin dividers. The dashboard is a plain two-column layout with a text sidebar and simple tables and forms, like an admin settings page, not a landing page.
5. Every interactive element has a visible `2 px` accent focus outline, a minimum `32 px` hit area, and WCAG AA contrast. No animation by default, and none at all when `prefers-reduced-motion` is set.
6. Messages are short, calm, and specific, for example `"Dictionary is not available right now."`, never cute or apologetic.

## Rule Set 3: Well-Managed Codebase

1. Keep exactly the structure in `PROJECT_SPEC.md`. Do not add folders or files outside it without explaining why in `docs/decisions.md`.
2. Extension modules: the service worker is declared with `"type": "module"` in the manifest; popup and options use `script type="module"`; content scripts are classic scripts listed in the manifest in dependency order that share one global object named `ReadEase` and use no `import` or `export`. Files in `apps/extension/shared` are plain scripts that attach to `globalThis.ReadEase`, and module files load them with a side-effect import such as `import "../shared/constants.js"`. The extension has no build step and cannot import from `packages/contracts`, so its API paths live in `apps/extension/shared/constants.js` and a test checks they match `packages/contracts`.
3. One file has one job and stays under `200` lines. One function does one thing and stays under `40` lines. Clear names, no abbreviations, no commented-out code, no dead code, no `console.log` in committed code (use the Fastify logger in the API).
4. In the API, routes only parse input and call services; services hold the logic; db code lives only in `apps/api/src/db` and in small repository functions. Every error goes through one error plugin that returns `{ error: { code, message } }` with the right status.
5. Configuration comes only from environment variables read in `apps/api/src/config.js` and validated with Zod at startup. Keep `.env.example` current and never commit `.env`. The variables are `PORT`, `DATABASE_URL`, `DATABASE_SSL`, `DATABASE_URL_TEST`, `JWT_SECRET`, `ALLOWED_ORIGINS`, and `NODE_ENV`. Use only free services that need no credit card and no paid API key; if something would need a key or a card, stop and tell the user.
6. Every pure function and every route gets a test. Run `npm run lint` and `npm test` before every commit and show the real output.
7. Git: small commits, imperative messages (for example `"Add reading ruler"`), one feature per commit, never commit `node_modules`, `.env`, or built files.
8. Record every non-obvious choice as a dated paragraph in `docs/decisions.md`, and keep `docs/architecture.md` and `docs/openapi.yaml` matching the code.
