import { API_ROUTES, profileIdParamSchema, profileInputSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

export async function profilesRoutes(app, options) {
  const { profilesRepo } = options;

  app.get(API_ROUTES.PROFILES, { preHandler: app.authenticate }, async (request) => {
    const profiles = await profilesRepo.listByUser(request.user.id);
    return { profiles };
  });

  app.post(API_ROUTES.PROFILES, { preHandler: app.authenticate }, async (request, reply) => {
    const body = profileInputSchema.parse(request.body);
    try {
      const profile = await profilesRepo.create(request.user.id, body);
      return reply.status(201).send({ profile });
    } catch (err) {
      if (err.code === "23505") {
        throw new AppError(409, "PROFILE_EXISTS", "A profile with that name already exists.");
      }
      throw err;
    }
  });

  app.put(API_ROUTES.PROFILE_BY_ID, { preHandler: app.authenticate }, async (request) => {
    const { id } = profileIdParamSchema.parse(request.params);
    const body = profileInputSchema.parse(request.body);
    const existing = await profilesRepo.findById(request.user.id, id);
    if (!existing) throw new AppError(404, "NOT_FOUND", "Profile not found.");

    // Last-write-wins using updatedAt timestamp.
    if (body.updatedAt && new Date(existing.updatedAt) > new Date(body.updatedAt)) {
      return { profile: existing };
    }
    try {
      const updated = await profilesRepo.update(request.user.id, id, body);
      return { profile: updated };
    } catch (err) {
      if (err.code === "23505") {
        throw new AppError(409, "PROFILE_EXISTS", "A profile with that name already exists.");
      }
      throw err;
    }
  });

  app.delete(API_ROUTES.PROFILE_BY_ID, { preHandler: app.authenticate }, async (request, reply) => {
    const { id } = profileIdParamSchema.parse(request.params);
    const removed = await profilesRepo.remove(request.user.id, id);
    if (!removed) throw new AppError(404, "NOT_FOUND", "Profile not found.");
    return reply.status(204).send();
  });
}
