import pg from "pg";

const { Pool } = pg;

// Docs: https://node-postgres.com/features/ssl
export function createPool(config, logger) {
  const hasUrlSslMode = /[?&]sslmode=/.test(config.databaseUrl);
  const options = {
    connectionString: config.databaseUrl,
    max: 10,
  };
  if (config.databaseSsl && !hasUrlSslMode) {
    options.ssl = { rejectUnauthorized: true };
  }
  const pool = new Pool(options);
  pool.on("error", (err) => {
    logger?.error({ err }, "Unexpected PostgreSQL pool error");
  });
  return pool;
}
