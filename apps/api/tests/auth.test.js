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

function makeFakeAuthRepo() {
  const users = new Map();
  const tokens = new Map();
  return {
    users,
    tokens,
    async createUser(email, passwordHash) {
      if (users.has(email)) {
        const err = new Error("duplicate");
        err.code = "23505";
        throw err;
      }
      const user = {
        id: crypto.randomUUID(),
        email,
        password_hash: passwordHash,
        created_at: new Date(),
      };
      users.set(email, user);
      return user;
    },
    async findUserByEmail(email) {
      return users.get(email) || null;
    },
    async insertRefreshToken(userId, tokenHash, expiresAt) {
      tokens.set(tokenHash, {
        id: crypto.randomUUID(),
        user_id: userId,
        token_hash: tokenHash,
        expires_at: expiresAt,
        revoked_at: null,
      });
    },
    async findRefreshToken(tokenHash) {
      return tokens.get(tokenHash) || null;
    },
    async revokeTokenById(id) {
      for (const row of tokens.values()) {
        if (row.id === id && !row.revoked_at) {
          row.revoked_at = new Date();
          return true;
        }
      }
      return false;
    },
    async revokeTokenByHash(userId, tokenHash) {
      const row = tokens.get(tokenHash);
      if (row && row.user_id === userId && !row.revoked_at) row.revoked_at = new Date();
    },
    async revokeAllForUser(userId) {
      for (const row of tokens.values()) {
        if (row.user_id === userId && !row.revoked_at) row.revoked_at = new Date();
      }
    },
  };
}

test("register, duplicate email, login success, and generic login failures", async () => {
  const authRepo = makeFakeAuthRepo();
  const app = await buildApp(baseConfig, { pool: {}, authRepo });

  const reg = await app.inject({
    method: "POST",
    url: "/v1/auth/register",
    payload: { email: "User@Example.com", password: "long-password-123" },
  });
  assert.equal(reg.statusCode, 201);
  assert.equal(reg.json().user.email, "user@example.com");
  assert.ok(reg.json().accessToken);
  assert.ok(reg.json().refreshToken);

  const dup = await app.inject({
    method: "POST",
    url: "/v1/auth/register",
    payload: { email: "user@example.com", password: "long-password-123" },
  });
  assert.equal(dup.statusCode, 409);
  assert.equal(dup.json().error.code, "EMAIL_TAKEN");

  const ok = await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "user@example.com", password: "long-password-123" },
  });
  assert.equal(ok.statusCode, 200);

  const badPass = await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "user@example.com", password: "wrong-password-123" },
  });
  const badEmail = await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "nobody@example.com", password: "wrong-password-123" },
  });
  assert.equal(badPass.statusCode, 401);
  assert.equal(badEmail.statusCode, 401);
  assert.equal(badPass.json().error.message, "Email or password is incorrect.");
  assert.equal(badEmail.json().error.message, "Email or password is incorrect.");
  await app.close();
});

test("refresh rotation, reuse revokes all user tokens, and JWT validation rejects bad tokens", async () => {
  const authRepo = makeFakeAuthRepo();
  const app = await buildApp(baseConfig, { pool: {}, authRepo });

  const reg = await app.inject({
    method: "POST",
    url: "/v1/auth/register",
    payload: { email: "alice@example.com", password: "alice-password-123" },
  });
  const firstRefresh = reg.json().refreshToken;

  const rotated = await app.inject({
    method: "POST",
    url: "/v1/auth/refresh",
    payload: { refreshToken: firstRefresh },
  });
  assert.equal(rotated.statusCode, 200);
  const secondRefresh = rotated.json().refreshToken;
  assert.notEqual(secondRefresh, firstRefresh);

  // Reuse of old refresh token must fail with TOKEN_REUSED and revoke active tokens too.
  const reused = await app.inject({
    method: "POST",
    url: "/v1/auth/refresh",
    payload: { refreshToken: firstRefresh },
  });
  assert.equal(reused.statusCode, 401);
  assert.equal(reused.json().error.code, "TOKEN_REUSED");

  const afterRevoke = await app.inject({
    method: "POST",
    url: "/v1/auth/refresh",
    payload: { refreshToken: secondRefresh },
  });
  assert.equal(afterRevoke.statusCode, 401);

  const expiredJwt = jwt.sign({ sub: "u1" }, baseConfig.jwtSecret, { expiresIn: "-1s" });
  const tamperedJwt = `${reg.json().accessToken.slice(0, -4)}xxxx`;
  for (const token of [expiredJwt, tamperedJwt]) {
    const res = await app.inject({
      method: "POST",
      url: "/v1/auth/logout",
      headers: { authorization: `Bearer ${token}` },
    });
    assert.equal(res.statusCode, 401);
    assert.equal(res.json().error.code, "UNAUTHENTICATED");
  }
  await app.close();
});

test("auth endpoints enforce strict rate limit", async () => {
  const app = await buildApp(
    { ...baseConfig, authRateLimitMax: 2 },
    { pool: {}, authRepo: makeFakeAuthRepo() }
  );
  await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "a@b.com", password: "password1234" },
  });
  await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "a@b.com", password: "password1234" },
  });
  const limited = await app.inject({
    method: "POST",
    url: "/v1/auth/login",
    payload: { email: "a@b.com", password: "password1234" },
  });
  assert.equal(limited.statusCode, 429);
  assert.equal(limited.json().error.code, "RATE_LIMITED");
  await app.close();
});
