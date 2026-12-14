import test from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";
import { UpstreamError } from "../src/plugins/errors.js";

const baseConfig = {
  nodeEnv: "test",
  port: 3000,
  databaseUrl: "postgres://user:pass@localhost:5432/readease",
  databaseSsl: false,
  jwtSecret: "a".repeat(64),
  allowedOrigins: ["https://readease.vercel.app"],
  rateLimitMax: 60,
};

function makeFakeCache() {
  const map = new Map();
  return {
    async getOrFetch(key, _apiName, _ttl, fetcher) {
      if (map.has(key)) return map.get(key);
      const val = await fetcher();
      map.set(key, val);
      return val;
    },
  };
}

function makeFakeServices(overrides = {}) {
  return {
    async lookupWord() {
      return {
        phonetic: "/ˈɹidiŋ/",
        audioUrl: "https://api.dictionaryapi.dev/media/pronunciations/en/reading-us.mp3",
        meanings: [{ partOfSpeech: "verb", definition: "To look at text.", example: null }],
      };
    },
    async getSynonyms() {
      return ["interpretation", "recital"];
    },
    async getWordMeta() {
      return { syllables: { count: 2, parts: [] }, frequency: 91.06 };
    },
    async getPictogram() {
      return { imageUrl: "https://static.arasaac.org/pictograms/2447/2447_300.png" };
    },
    async getSimpleSummary() {
      return { title: "Reading", extract: "Reading is understanding writing.", thumbnail: null };
    },
    async checkText() {
      return [{ offset: 2, length: 3, message: "Agreement error", replacements: ["have"] }];
    },
    async translateText() {
      return { translatedText: "पढ़ रहा है" };
    },
    ...overrides,
  };
}

test("GET /v1/words/:word returns full card and caches repeat lookups", async () => {
  let dictCalls = 0;
  const services = makeFakeServices({
    async lookupWord() {
      dictCalls += 1;
      return {
        phonetic: "/t/",
        audioUrl: null,
        meanings: [{ partOfSpeech: "n", definition: "d", example: null }],
      };
    },
  });
  const app = await buildApp(baseConfig, { pool: {}, cache: makeFakeCache(), services });
  const first = await app.inject({ method: "GET", url: "/v1/words/Reading" });
  assert.equal(first.statusCode, 200);
  assert.equal(first.headers["x-cache"], "MISS");
  assert.equal(first.json().word, "reading");
  assert.deepEqual(first.json().missing, ["audioUrl"]);

  const second = await app.inject({ method: "GET", url: "/v1/words/reading" });
  assert.equal(second.statusCode, 200);
  assert.equal(second.headers["x-cache"], "HIT");
  assert.equal(dictCalls, 1);

  const bad = await app.inject({ method: "GET", url: "/v1/words/bad_word!" });
  assert.equal(bad.statusCode, 400);
  await app.close();
});

test("GET /v1/words/:word returns partial card if one upstream fails, or 404 if all empty", async () => {
  const partialApp = await buildApp(baseConfig, {
    pool: {},
    cache: makeFakeCache(),
    services: makeFakeServices({
      async getPictogram() {
        throw new UpstreamError("Pictogram is not available right now.");
      },
    }),
  });
  const partial = await partialApp.inject({ method: "GET", url: "/v1/words/reading" });
  assert.equal(partial.statusCode, 200);
  assert.equal(partial.json().pictogramUrl, null);
  assert.ok(partial.json().missing.includes("pictogramUrl"));
  await partialApp.close();

  const emptyApp = await buildApp(baseConfig, {
    pool: {},
    cache: makeFakeCache(),
    services: makeFakeServices({
      async lookupWord() {
        return null;
      },
      async getSynonyms() {
        return [];
      },
      async getWordMeta() {
        return { syllables: null, frequency: null };
      },
      async getPictogram() {
        return null;
      },
    }),
  });
  const missing = await emptyApp.inject({ method: "GET", url: "/v1/words/zzzzqqqq" });
  assert.equal(missing.statusCode, 404);
  await emptyApp.close();
});

test("GET /v1/summary/:title, POST /v1/writing/check, and POST /v1/translate", async () => {
  const app = await buildApp(baseConfig, {
    pool: {},
    cache: makeFakeCache(),
    services: makeFakeServices(),
  });

  const sumOk = await app.inject({ method: "GET", url: "/v1/summary/Reading" });
  assert.equal(sumOk.statusCode, 200);
  assert.equal(sumOk.headers["x-cache"], "MISS");
  assert.equal(sumOk.json().title, "Reading");

  const sumHit = await app.inject({ method: "GET", url: "/v1/summary/reading" });
  assert.equal(sumHit.statusCode, 200);
  assert.equal(sumHit.headers["x-cache"], "HIT");

  const checkOk = await app.inject({
    method: "POST",
    url: "/v1/writing/check",
    payload: { text: "I has a apple" },
  });
  assert.equal(checkOk.statusCode, 200);
  assert.equal(checkOk.json().matches.length, 1);

  const checkBad = await app.inject({
    method: "POST",
    url: "/v1/writing/check",
    payload: { text: "hi", extra: true },
  });
  assert.equal(checkBad.statusCode, 400);

  const trOk = await app.inject({
    method: "POST",
    url: "/v1/translate",
    payload: { text: "reading", target: "hi" },
  });
  assert.equal(trOk.statusCode, 200);
  assert.equal(trOk.json().translatedText, "पढ़ रहा है");

  const trBad = await app.inject({
    method: "POST",
    url: "/v1/translate",
    payload: { text: "reading", target: "xx" },
  });
  assert.equal(trBad.statusCode, 400);
  await app.close();
});

test("rate limit returns 429 RATE_LIMITED with Retry-After header", async () => {
  const app = await buildApp(
    { ...baseConfig, rateLimitMax: 2 },
    {
      pool: {
        async query() {
          return { rows: [] };
        },
      },
      cache: makeFakeCache(),
      services: makeFakeServices(),
    }
  );
  await app.inject({ method: "GET", url: "/v1/health" });
  await app.inject({ method: "GET", url: "/v1/health" });
  const limited = await app.inject({ method: "GET", url: "/v1/health" });
  assert.equal(limited.statusCode, 429);
  assert.equal(limited.json().error.code, "RATE_LIMITED");
  assert.ok(limited.headers["retry-after"]);
  await app.close();
});
