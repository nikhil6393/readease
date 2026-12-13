# ReadEase Privacy Policy

ReadEase is built to work offline for core reading aids without sending web page content anywhere.

## What stays on your device

- Reading preferences (font, spacing, color themes, reading ruler, focus mode, voice, and speed) are stored in browser sync storage (`chrome.storage.sync`) and never leave your browser unless you sign in to sync profiles.
- Word card lookups cached locally (`readeaseWordCache`) and auth tokens (`readeaseAuth`) are stored only in `chrome.storage.local`.

## What is sent to the ReadEase server

Only when you trigger an optional feature:

- **Word card & hard-word frequency:** sends only the single word you looked up (or 7+ letter words in visible paragraphs when you turn on **Highlight hard words**).
- **Simple summary:** sends only the selected phrase (up to 100 characters) when you choose **Explain simply with ReadEase**.
- **Writing check:** sends only the text inside the field you clicked **Check my writing** on (up to 2000 characters). Password, email, and payment fields are excluded.
- **Translate:** sends only the word or short definition you asked to translate (up to 500 characters).
- **Accounts, profiles & saved words:** if you create an account, your email, argon2id password hash, synced reading profiles, and saved words are stored in PostgreSQL.

Full web pages are never sent to the server, request bodies are never logged, and no analytics or tracking scripts are used anywhere.

## Caching and retention

- Outside API responses (dictionary, Datamuse, Simple Wikipedia, ARASAAC) are cached in the shared `api_cache` table for 30 days (translations for 1 day) with no user identifier attached.
- Refresh tokens expire after 30 days and are stored only as SHA-256 hashes.

## Opt-in Reading Study

Joining the reading comfort study is optional and turned off by default. If you opt in:

- Your consent choice (`consented_at` / `withdrawn_at`) is stored with your account.
- Submitted ratings store only **font**, **theme**, **comfort score** (1 to 5), and **reading seconds** (1 to 3600) with a **random server-generated anonymous ID** and **no user ID**, so ratings cannot be linked back to an account.

## Export and delete your data

Signed-in users can export all account data, profiles, and saved words as JSON (`Download my data`) or permanently delete their account and all associated rows (`Delete my account`) from the ReadEase web dashboard at any time.
