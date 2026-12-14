import { z } from "zod";

export const API_ROUTES = Object.freeze({
  HEALTH: "/v1/health",
  AUTH_REGISTER: "/v1/auth/register",
  AUTH_LOGIN: "/v1/auth/login",
  AUTH_REFRESH: "/v1/auth/refresh",
  AUTH_LOGOUT: "/v1/auth/logout",
  PROFILES: "/v1/profiles",
  PROFILE_BY_ID: "/v1/profiles/:id",
  WORDLIST: "/v1/wordlist",
  WORDLIST_BY_ID: "/v1/wordlist/:id",
  ACCOUNT_EXPORT: "/v1/account/export",
  ACCOUNT_DELETE: "/v1/account",
  STUDY_CONSENT: "/v1/study/consent",
  STUDY_RATINGS: "/v1/study/ratings",
  STUDY_EXPORT: "/v1/study/export",
  WORD: "/v1/words/:word",
  SUMMARY: "/v1/summary/:title",
  WRITING_CHECK: "/v1/writing/check",
  TRANSLATE: "/v1/translate",
});

export const TRANSLATE_TARGETS = ["hi", "es", "fr", "de", "ar"];

export const authCredentialsSchema = z
  .object({
    email: z.string().trim().email().max(254),
    password: z.string().min(10, "Password must be at least 10 characters.").max(128),
  })
  .strict();

export const refreshTokenSchema = z
  .object({
    refreshToken: z.string().min(16).max(256),
  })
  .strict();

export const profileSettingsSchema = z
  .object({
    font: z.enum(["default", "opendyslexic", "lexend", "atkinson"]),
    size: z.number().min(100).max(200),
    letterSpacing: z.number().min(0).max(0.3),
    wordSpacing: z.number().min(0).max(0.6),
    lineHeight: z.number().min(1.2).max(2.4),
    theme: z.enum(["cream", "pastelBlue", "pastelYellow", "dark", "custom"]),
    customBg: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    customText: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  })
  .strict();

export const profileInputSchema = z
  .object({
    name: z.string().trim().min(1).max(40),
    settings: profileSettingsSchema,
    isActive: z.boolean().optional().default(false),
    updatedAt: z.string().datetime().optional(),
  })
  .strict();

export const profileIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const savedWordSchema = z
  .object({
    word: z.string().trim().min(1).max(40),
    definition: z.string().trim().min(1).max(300),
  })
  .strict();

export const wordlistIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const deleteAccountSchema = z
  .object({
    password: z.string().min(10).max(128),
  })
  .strict();

export const studyConsentSchema = z
  .object({
    consent: z.boolean(),
  })
  .strict();

export const studyRatingSchema = z
  .object({
    font: z.enum(["default", "opendyslexic", "lexend", "atkinson"]),
    theme: z.enum(["cream", "pastelBlue", "pastelYellow", "dark", "custom"]),
    comfortScore: z.number().int().min(1).max(5),
    readingSeconds: z.number().int().min(1).max(3600),
    condition: z.enum(["baseline", "readease"]).optional().default("readease"),
    wordCount: z.number().int().min(1).max(5000).optional(),
    comprehensionCorrect: z.boolean().optional(),
  })
  .strict();

export const wordParamSchema = z.object({
  word: z
    .string()
    .regex(/^[A-Za-z'-]{1,40}$/, "Word must be 1 to 40 letters, apostrophes, or hyphens."),
});

export const summaryParamSchema = z.object({
  title: z.string().trim().min(1).max(100),
});

export const writingCheckSchema = z
  .object({
    text: z.string().trim().min(1).max(2000),
  })
  .strict();

export const translateSchema = z
  .object({
    text: z.string().trim().min(1).max(500),
    target: z.enum(TRANSLATE_TARGETS),
  })
  .strict();
