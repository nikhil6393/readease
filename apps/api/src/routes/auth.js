import { API_ROUTES, authCredentialsSchema, refreshTokenSchema } from "@readease/contracts";

export async function authRoutes(app, options) {
  const { authService, authRateLimitMax } = options;
  const strictLimit = {
    config: { rateLimit: { max: authRateLimitMax, timeWindow: "1 minute" } },
  };

  app.post(API_ROUTES.AUTH_REGISTER, strictLimit, async (request, reply) => {
    const { email, password } = authCredentialsSchema.parse(request.body);
    const result = await authService.register(email, password);
    return reply.status(201).send(result);
  });

  app.post(API_ROUTES.AUTH_LOGIN, strictLimit, async (request) => {
    const { email, password } = authCredentialsSchema.parse(request.body);
    return authService.login(email, password);
  });

  app.post(API_ROUTES.AUTH_REFRESH, strictLimit, async (request) => {
    const { refreshToken } = refreshTokenSchema.parse(request.body);
    return authService.refresh(refreshToken);
  });

  app.post(API_ROUTES.AUTH_LOGOUT, { preHandler: app.authenticate }, async (request, reply) => {
    const parsed = request.body ? refreshTokenSchema.safeParse(request.body) : null;
    await authService.logout(request.user.id, parsed?.success ? parsed.data.refreshToken : null);
    return reply.status(204).send();
  });
}
