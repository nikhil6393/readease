import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";
import { buildApp } from "../src/app.js";

const baseConfig = {
  nodeEnv: "test",
  port: 3000,
  databaseUrl: "postgres://user:pass@localhost:5432/readease",
  databaseSsl: false,
  jwtSecret: "a".repeat(64),
  allowedOrigins: ["https://readease.vercel.app"],
  rateLimitMax: 60,
  authRateLimitMax: 10,
};

test("study ratings require consent and store no user reference", async () => {
  const userId = crypto.randomUUID();
  const consents = new Map();
  const ratings = [];
  const fakeStudyRepo = {
    async setConsent(uid, consent) {
      consents.set(uid, consent);
      return { consent };
    },
    async hasConsent(uid) {
      return consents.get(uid) === true;
    },
    async addRating(data) {
      const wpm = data.wordCount ? Math.round((data.wordCount * 60) / data.readingSeconds) : null;
      const row = {
        id: crypto.randomUUID(),
        anonymousId: crypto.randomUUID(),
        wpm,
        createdAt: new Date().toISOString(),
        ...data,
      };
      ratings.push(row);
      return row;
    },
    async listRatings() {
      return ratings;
    },
  };

  const app = await buildApp(baseConfig, { pool: {}, studyRepo: fakeStudyRepo });
  const auth = {
    authorization: `Bearer ${jwt.sign({ sub: userId }, baseConfig.jwtSecret, { expiresIn: "15m" })}`,
  };

  const blocked = await app.inject({
    method: "POST",
    url: "/v1/study/ratings",
    headers: auth,
    payload: { font: "lexend", theme: "cream", comfortScore: 4, readingSeconds: 120 },
  });
  assert.equal(blocked.statusCode, 403);
  assert.equal(blocked.json().error.code, "CONSENT_REQUIRED");

  const optedIn = await app.inject({
    method: "POST",
    url: "/v1/study/consent",
    headers: auth,
    payload: { consent: true },
  });
  assert.equal(optedIn.statusCode, 200);

  const created = await app.inject({
    method: "POST",
    url: "/v1/study/ratings",
    headers: auth,
    payload: {
      font: "lexend",
      theme: "cream",
      comfortScore: 5,
      readingSeconds: 90,
      condition: "readease",
      wordCount: 150,
      comprehensionCorrect: true,
    },
  });
  assert.equal(created.statusCode, 201);
  assert.equal(ratings.length, 1);
  assert.equal("userId" in ratings[0], false);
  assert.equal(ratings[0].wpm, 100);
  assert.ok(ratings[0].anonymousId);

  const csvRes = await app.inject({
    method: "GET",
    url: "/v1/study/export?format=csv",
    headers: auth,
  });
  assert.equal(csvRes.statusCode, 200);
  assert.match(csvRes.headers["content-type"], /text\/csv/);
  assert.match(csvRes.body, /anonymous_id,condition,font,theme/);
  assert.match(csvRes.body, /readease,lexend,cream,5,90,150,100,true/);

  await app.inject({
    method: "POST",
    url: "/v1/study/consent",
    headers: auth,
    payload: { consent: false },
  });
  const afterWithdraw = await app.inject({
    method: "POST",
    url: "/v1/study/ratings",
    headers: auth,
    payload: { font: "lexend", theme: "cream", comfortScore: 3, readingSeconds: 60 },
  });
  assert.equal(afterWithdraw.statusCode, 403);

  const sqlPath = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../src/db/migrations/007_study_ratings.sql"
  );
  const sql = await fs.readFile(sqlPath, "utf8");
  assert.equal(sql.includes("user_id"), false);
  await app.close();
});
