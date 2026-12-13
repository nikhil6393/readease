import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseDictionary } from "../src/services/dictionary.js";
import { parseSynonyms, parseWordMeta } from "../src/services/datamuse.js";
import { parseWikiSummary } from "../src/services/wiki.js";
import { parseArasaac } from "../src/services/arasaac.js";
import { parseLanguageTool } from "../src/services/languagetool.js";
import { parseTranslate } from "../src/services/translate.js";
import { createCache } from "../src/services/cache.js";

const SAMPLES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../docs/api-samples"
);

async function readSample(name) {
  return JSON.parse(await fs.readFile(path.join(SAMPLES_DIR, `${name}.json`), "utf8"));
}

test("service parsers clean real saved API samples", async () => {
  const dict = parseDictionary(await readSample("dictionary"));
  assert.equal(dict.phonetic, "/ˈɹidiŋ/");
  assert.match(dict.audioUrl, /^https:\/\/api\.dictionaryapi\.dev/);
  assert.equal(dict.meanings.length, 3);

  const syns = parseSynonyms(await readSample("datamuse-ml"));
  assert.equal(syns.length, 8);
  assert.equal(syns[0], "interpretation");

  const meta = parseWordMeta(await readSample("datamuse-sf"), "reading");
  assert.deepEqual(meta.syllables, { count: 2, parts: [] });
  assert.ok(meta.frequency > 90);

  const wiki = parseWikiSummary(await readSample("wiki"));
  assert.equal(wiki.title, "Reading");
  assert.ok(wiki.extract.length > 20);
  assert.match(wiki.thumbnail, /^https:\/\//);

  const arasaac = parseArasaac(await readSample("arasaac"));
  assert.equal(arasaac.imageUrl, "https://static.arasaac.org/pictograms/2447/2447_300.png");

  const lt = parseLanguageTool(await readSample("languagetool"));
  assert.equal(lt.length, 2);
  assert.deepEqual(lt[0].replacements, ["have"]);
  assert.deepEqual(lt[1].replacements, ["an"]);

  const tr = parseTranslate(await readSample("translate"));
  assert.equal(tr.translatedText, "पढ़ रहा है");
});

test("cache serves hits, refreshes expired entries, and shares concurrent fetches", async () => {
  const store = new Map();
  const fakePool = {
    async query(sql, params) {
      if (sql.startsWith("SELECT payload")) {
        const entry = store.get(params[0]);
        if (entry && entry.expiresAt > Date.now()) return { rows: [{ payload: entry.payload }] };
        return { rows: [] };
      }
      if (sql.startsWith("INSERT INTO api_cache")) {
        store.set(params[0], {
          payload: JSON.parse(params[2]),
          expiresAt: Date.now() + params[3] * 1000,
        });
      }
      return { rows: [] };
    },
  };
  const cache = createCache(fakePool);
  let calls = 0;
  const fetcher = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { value: calls };
  };

  const [a, b] = await Promise.all([
    cache.getOrFetch("dictionary:reading", "dictionary", 60, fetcher),
    cache.getOrFetch("dictionary:reading", "dictionary", 60, fetcher),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(a, { value: 1 });
  assert.deepEqual(b, { value: 1 });

  const hit = await cache.getOrFetch("dictionary:reading", "dictionary", 60, fetcher);
  assert.equal(calls, 1);
  assert.deepEqual(hit, { value: 1 });

  store.get("dictionary:reading").expiresAt = Date.now() - 1000;
  const refreshed = await cache.getOrFetch("dictionary:reading", "dictionary", 60, fetcher);
  assert.equal(calls, 2);
  assert.deepEqual(refreshed, { value: 2 });
});
