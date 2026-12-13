import jwt from "jsonwebtoken";
import { AppError } from "./errors.js";

function extractBearerToken(request) {
  const header = request.headers?.authorization;
  if (!header || typeof header !== "string") return null;
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  return token;
}

function verifyToken(token, jwtSecret) {
  try {
    const payload = jwt.verify(token, jwtSecret, { algorithms: ["HS256"] });
    if (!payload || typeof payload.sub !== "string") {
      throw new AppError(401, "UNAUTHENTICATED", "Sign in required.");
    }
    return { id: payload.sub };
  } catch {
    throw new AppError(401, "UNAUTHENTICATED", "Sign in required.");
  }
}

// Register authenticate and optionalAuthenticate decorators on Fastify.
export function registerAuthDecorators(app, config) {
  // Docs: https://fastify.dev/docs/latest/Reference/Decorators/
  app.decorate("authenticate", async (request) => {
    const token = extractBearerToken(request);
    if (!token) throw new AppError(401, "UNAUTHENTICATED", "Sign in required.");
    request.user = verifyToken(token, config.jwtSecret);
  });

  app.decorate("optionalAuthenticate", async (request) => {
    const token = extractBearerToken(request);
    request.user = token ? verifyToken(token, config.jwtSecret) : null;
  });
}
