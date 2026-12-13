import { ZodError } from "zod";

export class AppError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class UpstreamError extends AppError {
  constructor(message = "Service is not available right now.") {
    super(502, "UPSTREAM_UNAVAILABLE", message);
  }
}

// Format every API error consistently as { error: { code, message } }.
export async function registerErrorHandlers(app) {
  // Docs: https://fastify.dev/docs/latest/Reference/Server/#seterrorhandler
  app.setErrorHandler((err, request, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.statusCode).send({ error: { code: err.code, message: err.message } });
    }
    if (err instanceof ZodError) {
      const message = err.issues.map((issue) => issue.message).join("; ");
      return reply.status(400).send({ error: { code: "VALIDATION_ERROR", message } });
    }
    if (err.statusCode === 429) {
      return reply.status(429).send({
        error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." },
      });
    }
    request.log.error({ err }, "Unhandled request error");
    const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    const code = status === 500 ? "INTERNAL_ERROR" : "BAD_REQUEST";
    const message = status === 500 ? "Something went wrong. Please try again." : err.message;
    return reply.status(status).send({ error: { code, message } });
  });

  app.setNotFoundHandler((_request, reply) => {
    reply.status(404).send({ error: { code: "NOT_FOUND", message: "Route not found." } });
  });
}
