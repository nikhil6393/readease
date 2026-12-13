import fs from "node:fs/promises";
import path from "node:path";

const SAMPLES_DIR = path.resolve("docs/api-samples");
const USER_AGENT = "ReadEase/0.1 (accessibility-extension)";

const TARGETS = [
  {
    name: "dictionary",
    url: "https://api.dictionaryapi.dev/api/v2/entries/en/reading",
  },
  {
    name: "datamuse-ml",
    url: "https://api.datamuse.com/words?ml=reading&max=8",
  },
  {
    name: "datamuse-sf",
    url: "https://api.datamuse.com/words?sp=reading&md=sf&max=1",
  },
  {
    name: "wiki",
    url: "https://simple.wikipedia.org/api/rest_v1/page/summary/Reading",
  },
  {
    name: "arasaac",
    url: "https://api.arasaac.org/v1/pictograms/en/search/reading",
  },
  {
    name: "languagetool",
    url: "https://api.languagetool.org/v2/check",
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ text: "I has a apple", language: "en-US" }).toString(),
  },
  {
    name: "translate",
    url: "https://api.mymemory.translated.net/get?q=reading&langpair=en%7Chi",
  },
];

async function callOne(target) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(target.url, {
      method: target.method || "GET",
      headers: { "User-Agent": USER_AGENT, ...(target.headers || {}) },
      body: target.body,
      signal: controller.signal,
    });
    const text = await response.text();
    if (!response.ok) {
      return { name: target.name, ok: false, status: response.status, error: text.slice(0, 120) };
    }
    const json = JSON.parse(text);
    await fs.writeFile(
      path.join(SAMPLES_DIR, `${target.name}.json`),
      `${JSON.stringify(json, null, 2)}\n`
    );
    return { name: target.name, ok: true, status: response.status };
  } catch (err) {
    return { name: target.name, ok: false, status: 0, error: err.message };
  } finally {
    clearTimeout(timer);
  }
}

await fs.mkdir(SAMPLES_DIR, { recursive: true });
const results = await Promise.all(TARGETS.map(callOne));
let failed = 0;
for (const result of results) {
  if (result.ok) {
    process.stdout.write(`OK ${result.status} ${result.name}\n`);
  } else {
    failed += 1;
    process.stdout.write(`FAILED ${result.status} ${result.name} (${result.error})\n`);
  }
}
if (failed > 0) process.exitCode = 1;
