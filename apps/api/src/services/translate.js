import { fetchJson } from "./http.js";

// Shape verified from docs/api-samples/translate.json.
export function parseTranslate(raw) {
  const text = raw?.responseData?.translatedText;
  if (!text) return null;
  return { translatedText: text };
}

export async function translateText(text, target) {
  const params = new URLSearchParams({ q: text, langpair: `en|${target}` });
  const raw = await fetchJson(
    `https://api.mymemory.translated.net/get?${params.toString()}`,
    {},
    { serviceName: "Translation" }
  );
  return parseTranslate(raw);
}
