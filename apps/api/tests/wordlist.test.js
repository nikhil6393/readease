import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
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

function makeFakeWordlistRepo() {
  const rows = new Map();
  return {
    async listByUser(userId) {
      return [...rows.values()].filter((r) => r.userId === userId);
    },
    async save(userId, word, definition) {
      const clean = word.toLowerCase();
      for (const row of rows.values()) {
        if (row.userId === userId && row.word === clean) {
          row.definition = definition;
          return {
            id: row.id,
            word: row.word,
            definition: row.definition,
            createdAt: row.createdAt,
          };
        }
      }
      const id = crypto.randomUUID();
      const created = { id, userId, word: clean, definition, createdAt: new Date().toISOString() };
      rows.set(id, created);
      return { id, word: clean, definition, createdAt: created.createdAt };
    },
    async remove(userId, wordId) {
      const row = rows.get(wordId);
      if (!row || row.userId !== userId) return false;
      rows.delete(wordId);
      return true;
    },
  };
}

function authHeader(userId) {
  return {
    authorization: `Bearer ${jwt.sign({ sub: userId }, baseConfig.jwtSecret, { expiresIn: "15m" })}`,
  };
}

test("wordlist CRUD, validation, and cross-user isolation", async () => {
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const app = await buildApp(baseConfig, { pool: {}, wordlistRepo: makeFakeWordlistRepo() });

  const unauth = await app.inject({ method: "GET", url: "/v1/wordlist" });
  assert.equal(unauth.statusCode, 401);

  const saved = await app.inject({
    method: "POST",
    url: "/v1/wordlist",
    headers: authHeader(userA),
    payload: { word: "Reading", definition: "Looking at written text." },
  });
  assert.equal(saved.statusCode, 201);
  assert.equal(saved.json().word.word, "reading");
  const wordId = saved.json().word.id;

  const list = await app.inject({ method: "GET", url: "/v1/wordlist", headers: authHeader(userA) });
  assert.equal(list.statusCode, 200);
  assert.equal(list.json().words.length, 1);

  const bad = await app.inject({
    method: "POST",
    url: "/v1/wordlist",
    headers: authHeader(userA),
    payload: { word: "", definition: "x" },
  });
  assert.equal(bad.statusCode, 400);

  const crossDelete = await app.inject({
    method: "DELETE",
    url: `/v1/wordlist/${wordId}`,
    headers: authHeader(userB),
  });
  assert.equal(crossDelete.statusCode, 404);

  const ownDelete = await app.inject({
    method: "DELETE",
    url: `/v1/wordlist/${wordId}`,
    headers: authHeader(userA),
  });
  assert.equal(ownDelete.statusCode, 204);
  await app.close();
});
