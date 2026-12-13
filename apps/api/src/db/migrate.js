import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadConfig } from "../config.js";
import { createPool } from "./pool.js";

const DEFAULT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

async function ensureMigrationsTable(client) {
  await client.query(
    `CREATE TABLE IF NOT EXISTS schema_migrations (
      filename text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    );`
  );
}

// Apply pending numbered SQL migration files inside per-file transactions.
export async function runMigrations(pool, migrationsDir = DEFAULT_DIR) {
  const entries = await fs.readdir(migrationsDir);
  const files = entries.filter((name) => name.endsWith(".sql")).sort();
  const client = await pool.connect();
  const appliedNow = [];
  try {
    await ensureMigrationsTable(client);
    const { rows } = await client.query("SELECT filename FROM schema_migrations");
    const done = new Set(rows.map((row) => row.filename));
    for (const filename of files) {
      if (done.has(filename)) continue;
      const sql = await fs.readFile(path.join(migrationsDir, filename), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [filename]);
        await client.query("COMMIT");
        appliedNow.push(filename);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }
    return appliedNow;
  } finally {
    client.release();
  }
}

const isEntrypoint =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  const config = loadConfig();
  const pool = createPool(config);
  runMigrations(pool)
    .then(() => pool.end())
    .catch(async (err) => {
      process.stderr.write(`${err.message}\n`);
      await pool.end();
      process.exit(1);
    });
}
