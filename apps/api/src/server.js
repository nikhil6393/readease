import { loadConfig } from "./config.js";
import { buildApp } from "./app.js";
import { createPool } from "./db/pool.js";
import { createCache } from "./services/cache.js";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const config = loadConfig();
const pool = createPool(config);
const cache = createCache(pool);
const app = await buildApp(config, { pool, cache });

const cleanupTimer = setInterval(() => {
  cache.cleanupExpired().catch((err) => app.log.error({ err }, "Cache cleanup failed"));
}, ONE_DAY_MS);
cleanupTimer.unref();

try {
  // Docs: https://fastify.dev/docs/latest/Reference/Server/#listen
  await app.listen({ port: config.port, host: "0.0.0.0" });
} catch (err) {
  app.log.error({ err }, "Failed to start API server");
  process.exit(1);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    clearInterval(cleanupTimer);
    await app.close();
    await pool.end();
    process.exit(0);
  });
}
