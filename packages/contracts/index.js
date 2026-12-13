import { z } from "zod";

export const API_ROUTES = Object.freeze({
  HEALTH: "/v1/health",
  WORD: "/v1/words/:word",
  SUMMARY: "/v1/summary/:title",
  WRITING_CHECK: "/v1/writing/check",
  TRANSLATE: "/v1/translate",
});

export const TRANSLATE_TARGETS = ["hi", "es", "fr", "de", "ar"];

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
