import { fetchJson } from "./http.js";

// Shapes verified from docs/api-samples/datamuse-ml.json and datamuse-sf.json.
export function parseSynonyms(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 8)
    .map((item) => item.word)
    .filter(Boolean);
}

export function parseWordMeta(raw, targetWord) {
  const list = Array.isArray(raw) ? raw : [];
  const entry =
    list.find((item) => item.word?.toLowerCase() === targetWord.toLowerCase()) || list[0];
  if (!entry) return { syllables: null, frequency: null };
  const freqTag = Array.isArray(entry.tags)
    ? entry.tags.find((tag) => typeof tag === "string" && tag.startsWith("f:"))
    : null;
  const frequency = freqTag ? Number(freqTag.slice(2)) : null;
  const count = typeof entry.numSyllables === "number" ? entry.numSyllables : null;
  return {
    syllables: count === null ? null : { count, parts: [] },
    frequency: Number.isFinite(frequency) ? frequency : null,
  };
}

export async function getSynonyms(word) {
  const url = `https://api.datamuse.com/words?ml=${encodeURIComponent(word)}&max=8`;
  const raw = await fetchJson(url, {}, { serviceName: "Datamuse" });
  return parseSynonyms(raw);
}

export async function getWordMeta(word) {
  const url = `https://api.datamuse.com/words?sp=${encodeURIComponent(word)}&md=sf&max=1`;
  const raw = await fetchJson(url, {}, { serviceName: "Datamuse" });
  return parseWordMeta(raw, word);
}
