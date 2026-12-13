import { fetchJson } from "./http.js";

// Shape verified from docs/api-samples/dictionary.json.
export function parseDictionary(raw) {
  const entry = Array.isArray(raw) ? raw[0] : null;
  if (!entry) return null;
  const phonetics = Array.isArray(entry.phonetics) ? entry.phonetics : [];
  const phonetic = entry.phonetic || phonetics.find((p) => p.text)?.text || null;
  const audioUrl = phonetics.find((p) => p.audio)?.audio || null;
  const meanings = [];
  for (const group of entry.meanings || []) {
    for (const def of group.definitions || []) {
      if (meanings.length >= 3) break;
      meanings.push({
        partOfSpeech: group.partOfSpeech || "",
        definition: def.definition || "",
        example: def.example || null,
      });
    }
    if (meanings.length >= 3) break;
  }
  return { phonetic, audioUrl, meanings };
}

export async function lookupWord(word) {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`;
  const raw = await fetchJson(url, {}, { allowNotFound: true, serviceName: "Dictionary" });
  return parseDictionary(raw);
}
