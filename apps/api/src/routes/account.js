import argon2 from "argon2";
import { API_ROUTES, deleteAccountSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

export async function accountRoutes(app, options) {
  const { accountRepo } = options;

  app.get(API_ROUTES.ACCOUNT_EXPORT, { preHandler: app.authenticate }, async (request) => {
    const data = await accountRepo.exportUserData(request.user.id);
    if (!data) throw new AppError(404, "NOT_FOUND", "Account not found.");
    return data;
  });

  app.delete(
    API_ROUTES.ACCOUNT_DELETE,
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { password } = deleteAccountSchema.parse(request.body);
      const user = await accountRepo.findUserAuth(request.user.id);
      if (!user) throw new AppError(404, "NOT_FOUND", "Account not found.");
      const ok = await argon2.verify(user.password_hash, password);
      if (!ok) throw new AppError(401, "INVALID_CREDENTIALS", "Password is incorrect.");
      await accountRepo.deleteUser(request.user.id);
      return reply.status(204).send();
    }
  );
}
