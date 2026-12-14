import { API_ROUTES, studyConsentSchema, studyRatingSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

function ratingsToCsv(rows) {
  const cols = [
    "anonymous_id",
    "condition",
    "font",
    "theme",
    "comfort_score",
    "reading_seconds",
    "word_count",
    "wpm",
    "comprehension_correct",
    "created_at",
  ];
  const lines = rows.map((r) =>
    [
      r.anonymousId,
      r.condition,
      r.font,
      r.theme,
      r.comfortScore,
      r.readingSeconds,
      r.wordCount ?? "",
      r.wpm ?? "",
      r.comprehensionCorrect ?? "",
      r.createdAt,
    ].join(",")
  );
  return [cols.join(","), ...lines].join("\n");
}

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

  app.get(API_ROUTES.STUDY_EXPORT, { preHandler: app.authenticate }, async (request, reply) => {
    const ratings = await studyRepo.listRatings();
    if (request.query?.format === "csv") {
      return reply
        .header("content-type", "text/csv; charset=utf-8")
        .header("content-disposition", 'attachment; filename="readease-study.csv"')
        .send(ratingsToCsv(ratings));
    }
    return { ratings };
  });
}
