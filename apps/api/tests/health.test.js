import test from "node:test";
import assert from "node:assert/strict";
import { buildApp } from "../src/app.js";
import { createPool } from "../src/db/pool.js";

const testConfig = {
  nodeEnv: "test",
  port: 3000,
  databaseUrl: "postgres://user:pass@localhost:5432/readease",
  databaseSsl: false,
  jwtSecret: "a".repeat(64),
  allowedOrigins: ["https://readease.vercel.app"],
};

test("GET /v1/health returns 200 when database responds", async () => {
  const fakePool = {
    async query(sql) {
      assert.equal(sql, "SELECT 1");
      return { rows: [{ "?column?": 1 }] };
    },
  };
  const app = await buildApp(testConfig, { pool: fakePool });
  const response = await app.inject({ method: "GET", url: "/v1/health" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok", database: "up" });
  await app.close();
});

test("GET /v1/health returns 503 when database fails", async () => {
  const failingPool = {
    async query() {
      throw new Error("connection refused");
    },
  };
  const app = await buildApp(testConfig, { pool: failingPool });
  const response = await app.inject({ method: "GET", url: "/v1/health" });
  assert.equal(response.statusCode, 503);
  assert.deepEqual(response.json(), {
    error: {
      code: "DATABASE_UNAVAILABLE",
      message: "Database is not available right now.",
    },
  });
  await app.close();
});

test(
  "GET /v1/health succeeds against DATABASE_URL_TEST",
  { skip: process.env.DATABASE_URL_TEST ? false : "DATABASE_URL_TEST is not set" },
  async () => {
    const config = {
      ...testConfig,
      databaseUrl: process.env.DATABASE_URL_TEST,
      databaseSsl: true,
    };
    const pool = createPool(config);
    const app = await buildApp(config, { pool });
    try {
      const response = await app.inject({ method: "GET", url: "/v1/health" });
      assert.equal(response.statusCode, 200);
      assert.deepEqual(response.json(), { status: "ok", database: "up" });
    } finally {
      await app.close();
      await pool.end();
    }
  }
);
