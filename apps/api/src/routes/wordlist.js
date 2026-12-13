import { API_ROUTES, savedWordSchema, wordlistIdParamSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

export async function wordlistRoutes(app, options) {
  const { wordlistRepo } = options;

  app.get(API_ROUTES.WORDLIST, { preHandler: app.authenticate }, async (request) => {
    const words = await wordlistRepo.listByUser(request.user.id);
    return { words };
  });

  app.post(API_ROUTES.WORDLIST, { preHandler: app.authenticate }, async (request, reply) => {
    const { word, definition } = savedWordSchema.parse(request.body);
    const saved = await wordlistRepo.save(request.user.id, word, definition);
    return reply.status(201).send({ word: saved });
  });

  app.delete(
    API_ROUTES.WORDLIST_BY_ID,
    { preHandler: app.authenticate },
    async (request, reply) => {
      const { id } = wordlistIdParamSchema.parse(request.params);
      const removed = await wordlistRepo.remove(request.user.id, id);
      if (!removed) throw new AppError(404, "NOT_FOUND", "Saved word not found.");
      return reply.status(204).send();
    }
  );
}
