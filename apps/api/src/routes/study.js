import { API_ROUTES, studyConsentSchema, studyRatingSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

export async function studyRoutes(app, options) {
  const { studyRepo } = options;

  app.post(API_ROUTES.STUDY_CONSENT, { preHandler: app.authenticate }, async (request) => {
    const { consent } = studyConsentSchema.parse(request.body);
    return studyRepo.setConsent(request.user.id, consent);
  });

  app.post(API_ROUTES.STUDY_RATINGS, { preHandler: app.authenticate }, async (request, reply) => {
    const body = studyRatingSchema.parse(request.body);
    const consented = await studyRepo.hasConsent(request.user.id);
    if (!consented) {
      throw new AppError(403, "CONSENT_REQUIRED", "Opt-in study consent is required.");
    }
    const rating = await studyRepo.addRating(body);
    return reply.status(201).send({ rating });
  });
}
