import { AppError } from "../plugins/errors.js";

export async function healthRoutes(app, options) {
  const { pool } = options;

  // Check database connectivity with SELECT 1.
  app.get("/v1/health", async () => {
    try {
      await pool.query("SELECT 1");
      return { status: "ok", database: "up" };
    } catch {
      throw new AppError(503, "DATABASE_UNAVAILABLE", "Database is not available right now.");
    }
  });
}
