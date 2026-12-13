import { API_ROUTES, translateSchema, writingCheckSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

const ONE_DAY = 24 * 60 * 60;

export async function writingRoutes(app, options) {
  const { cache, services } = options;

  app.post(API_ROUTES.WRITING_CHECK, async (request) => {
    const { text } = writingCheckSchema.parse(request.body);
    const matches = await services.checkText(text);
    return { matches };
  });

  app.post(API_ROUTES.TRANSLATE, async (request) => {
    const { text, target } = translateSchema.parse(request.body);
    const key = `translate:${target}:${text.toLowerCase()}`;
    const result = await cache.getOrFetch(key, "translate", ONE_DAY, () =>
      services.translateText(text, target)
    );
    if (!result)
      throw new AppError(502, "UPSTREAM_UNAVAILABLE", "Translation is not available right now.");
    return result;
  });
}
