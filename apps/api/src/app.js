import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { createPool } from "./db/pool.js";
import { registerErrorHandlers } from "./plugins/errors.js";
import { healthRoutes } from "./routes/health.js";

// Build the configured Fastify application instance for server or tests.
export async function buildApp(config, deps = {}) {
  // Docs: https://fastify.dev/docs/latest/Reference/Logging/
  const logger =
    config.nodeEnv === "test"
      ? false
      : {
          level: "info",
          redact: ["req.headers.authorization"],
        };

  const app = Fastify({ logger });
  const pool = deps.pool || createPool(config, app.log);

  await app.register(helmet);
  await app.register(cors, { origin: config.allowedOrigins });
  await app.register(rateLimit, { max: 120, timeWindow: "1 minute" });
  await registerErrorHandlers(app);
  await app.register(healthRoutes, { pool });

  if (!deps.pool) {
    app.addHook("onClose", async () => {
      await pool.end();
    });
  }

  return app;
}
