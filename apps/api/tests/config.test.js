import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config.js";

const validEnv = {
  NODE_ENV: "test",
  PORT: "4000",
  DATABASE_URL: "postgres://user:pass@localhost:5432/readease",
  DATABASE_SSL: "false",
  JWT_SECRET: "a".repeat(64),
  ALLOWED_ORIGINS: "https://readease.vercel.app, https://example.com",
};

test("loadConfig parses valid environment variables", () => {
  const config = loadConfig(validEnv);
  assert.equal(config.nodeEnv, "test");
  assert.equal(config.port, 4000);
  assert.equal(config.databaseSsl, false);
  assert.deepEqual(config.allowedOrigins, ["https://readease.vercel.app", "https://example.com"]);
});

test("loadConfig throws when required variables are missing or invalid", () => {
  assert.throws(() => loadConfig({}), /Invalid environment configuration/);
  assert.throws(() => loadConfig({ ...validEnv, JWT_SECRET: "short" }), /JWT_SECRET/);
  assert.throws(() => loadConfig({ ...validEnv, DATABASE_SSL: "yes" }), /DATABASE_SSL/);
});
