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

const sampleSettings = {
  font: "lexend",
  size: 120,
  letterSpacing: 0.05,
  wordSpacing: 0.15,
  lineHeight: 1.7,
  theme: "cream",
  customBg: "#FAF6EC",
  customText: "#1A1A1A",
};

function makeFakeProfilesRepo() {
  const rows = new Map();
  return {
    async listByUser(userId) {
      return [...rows.values()].filter((r) => r.userId === userId);
    },
    async findById(userId, profileId) {
      const row = rows.get(profileId);
      return row && row.userId === userId ? row : null;
    },
    async create(userId, data) {
      const id = crypto.randomUUID();
      const row = {
        id,
        userId,
        name: data.name,
        settings: data.settings,
        isActive: data.isActive,
        updatedAt: data.updatedAt || new Date().toISOString(),
      };
      rows.set(id, row);
      return {
        id: row.id,
        name: row.name,
        settings: row.settings,
        isActive: row.isActive,
        updatedAt: row.updatedAt,
      };
    },
    async update(userId, profileId, data) {
      const row = rows.get(profileId);
      if (!row || row.userId !== userId) return null;
      row.name = data.name;
      row.settings = data.settings;
      row.isActive = data.isActive;
      row.updatedAt = data.updatedAt || new Date().toISOString();
      return {
        id: row.id,
        name: row.name,
        settings: row.settings,
        isActive: row.isActive,
        updatedAt: row.updatedAt,
      };
    },
    async remove(userId, profileId) {
      const row = rows.get(profileId);
      if (!row || row.userId !== userId) return false;
      rows.delete(profileId);
      return true;
    },
  };
}

function authHeader(userId) {
  return {
    authorization: `Bearer ${jwt.sign({ sub: userId }, baseConfig.jwtSecret, { expiresIn: "15m" })}`,
  };
}

test("profiles CRUD, last-write-wins, and cross-user isolation", async () => {
  const userA = crypto.randomUUID();
  const userB = crypto.randomUUID();
  const app = await buildApp(baseConfig, { pool: {}, profilesRepo: makeFakeProfilesRepo() });

  const unauth = await app.inject({ method: "GET", url: "/v1/profiles" });
  assert.equal(unauth.statusCode, 401);

  const created = await app.inject({
    method: "POST",
    url: "/v1/profiles",
    headers: authHeader(userA),
    payload: {
      name: "Everyday",
      settings: sampleSettings,
      isActive: true,
      updatedAt: "2026-12-13T10:00:00.000Z",
    },
  });
  assert.equal(created.statusCode, 201);
  const profileId = created.json().profile.id;

  // Older timestamp loses to newer stored row.
  const stale = await app.inject({
    method: "PUT",
    url: `/v1/profiles/${profileId}`,
    headers: authHeader(userA),
    payload: {
      name: "Stale",
      settings: sampleSettings,
      isActive: true,
      updatedAt: "2026-12-13T09:00:00.000Z",
    },
  });
  assert.equal(stale.statusCode, 200);
  assert.equal(stale.json().profile.name, "Everyday");

  // User B gets 404 (not 403) when trying to update or delete User A's profile.
  const crossUpdate = await app.inject({
    method: "PUT",
    url: `/v1/profiles/${profileId}`,
    headers: authHeader(userB),
    payload: { name: "Hijack", settings: sampleSettings, isActive: false },
  });
  assert.equal(crossUpdate.statusCode, 404);

  const crossDelete = await app.inject({
    method: "DELETE",
    url: `/v1/profiles/${profileId}`,
    headers: authHeader(userB),
  });
  assert.equal(crossDelete.statusCode, 404);

  const ownDelete = await app.inject({
    method: "DELETE",
    url: `/v1/profiles/${profileId}`,
    headers: authHeader(userA),
  });
  assert.equal(ownDelete.statusCode, 204);
  await app.close();
});
