import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createPool } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";

test("runMigrations applies pending files in sorted order inside transactions", async () => {
  const executed = [];
  const fakeClient = {
    async query(sql, params) {
      if (sql.startsWith("SELECT filename")) return { rows: [{ filename: "001_users.sql" }] };
      if (sql.startsWith("INSERT INTO schema_migrations")) executed.push(`RECORD:${params[0]}`);
      else if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") executed.push(sql);
      return { rows: [] };
    },
    release() {},
  };
  const fakePool = {
    async connect() {
      return fakeClient;
    },
  };

  const applied = await runMigrations(fakePool);
  assert.deepEqual(applied, [
    "002_refresh_tokens.sql",
    "003_profiles.sql",
    "004_saved_words.sql",
    "005_api_cache.sql",
    "006_study_consents.sql",
    "007_study_ratings.sql",
    "008_study_ab_metrics.sql",
  ]);
  assert.equal(executed[0], "BEGIN");
  assert.equal(executed[1], "RECORD:002_refresh_tokens.sql");
  assert.equal(executed[2], "COMMIT");
});

test(
  "runMigrations creates all 7 tables in an isolated Postgres schema",
  { skip: process.env.DATABASE_URL_TEST ? false : "DATABASE_URL_TEST is not set" },
  async () => {
    const schema = `test_${crypto.randomUUID().replaceAll("-", "")}`;
    const pool = createPool({ databaseUrl: process.env.DATABASE_URL_TEST, databaseSsl: true });
    const admin = await pool.connect();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    admin.release();

    const scopedPool = {
      async connect() {
        const client = await pool.connect();
        await client.query(`SET search_path TO "${schema}", public`);
        return client;
      },
    };

    try {
      const firstRun = await runMigrations(scopedPool);
      assert.equal(firstRun.length, 8);
      const secondRun = await runMigrations(scopedPool);
      assert.equal(secondRun.length, 0);
    } finally {
      const cleanup = await pool.connect();
      await cleanup.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      cleanup.release();
      await pool.end();
    }
  }
);
