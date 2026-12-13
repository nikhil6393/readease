import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import argon2 from "argon2";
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

test("GET /v1/account/export excludes password hashes and DELETE /v1/account cascades rows", async () => {
  const userId = crypto.randomUUID();
  const passwordHash = await argon2.hash("correct-password-123", { type: argon2.argon2id });
  const state = {
    user: {
      id: userId,
      email: "user@example.com",
      password_hash: passwordHash,
      created_at: new Date(),
    },
    profiles: [{ userId, name: "Everyday", settings: {}, isActive: true }],
    savedWords: [{ userId, word: "reading", definition: "looking at text" }],
    refreshTokens: [{ userId, tokenHash: "secret-hash" }],
  };

  const fakeAccountRepo = {
    async findUserAuth(id) {
      return state.user && state.user.id === id ? state.user : null;
    },
    async exportUserData(id) {
      if (!state.user || state.user.id !== id) return null;
      return {
        exportedAt: new Date().toISOString(),
        account: { email: state.user.email, createdAt: state.user.created_at.toISOString() },
        profiles: state.profiles,
        savedWords: state.savedWords,
      };
    },
    async deleteUser(id) {
      if (!state.user || state.user.id !== id) return false;
      state.user = null;
      state.profiles = [];
      state.savedWords = [];
      state.refreshTokens = [];
      return true;
    },
  };

  const app = await buildApp(baseConfig, { pool: {}, accountRepo: fakeAccountRepo });
  const auth = {
    authorization: `Bearer ${jwt.sign({ sub: userId }, baseConfig.jwtSecret, { expiresIn: "15m" })}`,
  };

  const exp = await app.inject({ method: "GET", url: "/v1/account/export", headers: auth });
  assert.equal(exp.statusCode, 200);
  const bodyText = exp.body;
  assert.equal(bodyText.includes("password"), false);
  assert.equal(bodyText.includes("tokenHash"), false);
  assert.equal(exp.json().account.email, "user@example.com");

  const wrongPass = await app.inject({
    method: "DELETE",
    url: "/v1/account",
    headers: auth,
    payload: { password: "wrong-password-123" },
  });
  assert.equal(wrongPass.statusCode, 401);

  const deleted = await app.inject({
    method: "DELETE",
    url: "/v1/account",
    headers: auth,
    payload: { password: "correct-password-123" },
  });
  assert.equal(deleted.statusCode, 204);
  assert.equal(state.profiles.length, 0);
  assert.equal(state.savedWords.length, 0);
  assert.equal(state.refreshTokens.length, 0);
  await app.close();
});
