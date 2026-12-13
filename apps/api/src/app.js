import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { createPool } from "./db/pool.js";
import { createAuthRepo } from "./db/auth-repo.js";
import { createProfilesRepo } from "./db/profiles-repo.js";
import { createWordlistRepo } from "./db/wordlist-repo.js";
import { createAccountRepo } from "./db/account-repo.js";
import { createStudyRepo } from "./db/study-repo.js";
import { registerAuthDecorators } from "./plugins/auth.js";
import { registerErrorHandlers } from "./plugins/errors.js";
import { healthRoutes } from "./routes/health.js";
import { authRoutes } from "./routes/auth.js";
import { profilesRoutes } from "./routes/profiles.js";
import { wordlistRoutes } from "./routes/wordlist.js";
import { accountRoutes } from "./routes/account.js";
import { studyRoutes } from "./routes/study.js";
import { wordsRoutes } from "./routes/words.js";
import { writingRoutes } from "./routes/writing.js";
import { createAuthService } from "./services/auth.js";
import { createCache } from "./services/cache.js";
import { lookupWord } from "./services/dictionary.js";
import { getSynonyms, getWordMeta } from "./services/datamuse.js";
import { getSimpleSummary } from "./services/wiki.js";
import { getPictogram } from "./services/arasaac.js";
import { checkText } from "./services/languagetool.js";
import { translateText } from "./services/translate.js";

const DEFAULT_SERVICES = {
  lookupWord,
  getSynonyms,
  getWordMeta,
  getSimpleSummary,
  getPictogram,
  checkText,
  translateText,
};

// Build the configured Fastify application instance for server or tests.
export async function buildApp(config, deps = {}) {
  // Docs: https://fastify.dev/docs/latest/Reference/Logging/
  const logger =
    config.nodeEnv === "test"
      ? false
      : {
          level: "info",
          redact: ["req.headers.authorization"],
        };

  const app = Fastify({ logger });
  const pool = deps.pool || createPool(config, app.log);
  const cache = deps.cache || createCache(pool);
  const authRepo = deps.authRepo || createAuthRepo(pool);
  const profilesRepo = deps.profilesRepo || createProfilesRepo(pool);
  const wordlistRepo = deps.wordlistRepo || createWordlistRepo(pool);
  const accountRepo = deps.accountRepo || createAccountRepo(pool);
  const studyRepo = deps.studyRepo || createStudyRepo(pool);
  const authService = deps.authService || createAuthService(authRepo, config.jwtSecret);
  const services = { ...DEFAULT_SERVICES, ...(deps.services || {}) };

  await app.register(helmet);
  await app.register(cors, { origin: config.allowedOrigins });
  // Docs: https://github.com/fastify/fastify-rate-limit
  await app.register(rateLimit, {
    max: config.rateLimitMax ?? 60,
    timeWindow: "1 minute",
    addHeaders: { "retry-after": true },
  });
  registerAuthDecorators(app, config);
  await registerErrorHandlers(app);
  await app.register(healthRoutes, { pool });
  await app.register(authRoutes, {
    authService,
    authRateLimitMax: config.authRateLimitMax ?? 10,
  });
  await app.register(profilesRoutes, { profilesRepo });
  await app.register(wordlistRoutes, { wordlistRepo });
  await app.register(accountRoutes, { accountRepo });
  await app.register(studyRoutes, { studyRepo });
  await app.register(wordsRoutes, { cache, services });
  await app.register(writingRoutes, { cache, services });

  if (!deps.pool) {
    app.addHook("onClose", async () => {
      await pool.end();
    });
  }

  return app;
}
