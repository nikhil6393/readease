import { loadConfig } from "./config.js";
import { buildApp } from "./app.js";

const config = loadConfig();
const app = await buildApp(config);

try {
  // Docs: https://fastify.dev/docs/latest/Reference/Server/#listen
  await app.listen({ port: config.port, host: "0.0.0.0" });
} catch (err) {
  app.log.error({ err }, "Failed to start API server");
  process.exit(1);
}

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await app.close();
    process.exit(0);
  });
}
