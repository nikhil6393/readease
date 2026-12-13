import { API_ROUTES, summaryParamSchema, wordParamSchema } from "@readease/contracts";
import { AppError } from "../plugins/errors.js";

const THIRTY_DAYS = 30 * 24 * 60 * 60;

function pickResult(settled) {
  return settled.status === "fulfilled" ? settled.value : null;
}

function buildWordCard(word, [dictRes, synRes, metaRes, picRes]) {
  const dict = pickResult(dictRes);
  const syn = pickResult(synRes);
  const meta = pickResult(metaRes);
  const pic = pickResult(picRes);
  const card = {
    word,
    syllables: meta?.syllables ?? null,
    phonetic: dict?.phonetic ?? null,
    audioUrl: dict?.audioUrl ?? null,
    meanings: dict?.meanings?.length ? dict.meanings : null,
    synonyms: syn?.length ? syn : null,
    frequency: meta?.frequency ?? null,
    pictogramUrl: pic?.imageUrl ?? null,
  };
  const missing = Object.entries(card)
    .filter(([key, value]) => key !== "word" && value === null)
    .map(([key]) => key);
  return { ...card, missing };
}

export async function wordsRoutes(app, options) {
  const { cache, services } = options;

  app.get(API_ROUTES.WORD, async (request) => {
    const { word } = wordParamSchema.parse(request.params);
    const keyWord = word.toLowerCase();
    const settled = await Promise.allSettled([
      cache.getOrFetch(`dictionary:${keyWord}`, "dictionary", THIRTY_DAYS, () =>
        services.lookupWord(keyWord)
      ),
      cache.getOrFetch(`datamuse-ml:${keyWord}`, "datamuse", THIRTY_DAYS, () =>
        services.getSynonyms(keyWord)
      ),
      cache.getOrFetch(`datamuse-sf:${keyWord}`, "datamuse", THIRTY_DAYS, () =>
        services.getWordMeta(keyWord)
      ),
      cache.getOrFetch(`arasaac:${keyWord}`, "arasaac", THIRTY_DAYS, () =>
        services.getPictogram(keyWord)
      ),
    ]);
    const card = buildWordCard(keyWord, settled);
    const hasAnyData = card.missing.length < 7;
    if (!hasAnyData) throw new AppError(404, "NOT_FOUND", "Word not found.");
    return card;
  });

  app.get(API_ROUTES.SUMMARY, async (request) => {
    const { title } = summaryParamSchema.parse(request.params);
    const keyTitle = title.toLowerCase();
    const summary = await cache.getOrFetch(`wiki:${keyTitle}`, "wiki", THIRTY_DAYS, () =>
      services.getSimpleSummary(title)
    );
    if (!summary) throw new AppError(404, "NOT_FOUND", "No simple summary found.");
    return summary;
  });
}
