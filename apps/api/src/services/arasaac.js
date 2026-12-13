import { fetchJson } from "./http.js";

// Shape verified from docs/api-samples/arasaac.json.
export function parseArasaac(raw) {
  const first = Array.isArray(raw) ? raw[0] : null;
  if (!first || typeof first._id !== "number") return null;
  return {
    imageUrl: `https://static.arasaac.org/pictograms/${first._id}/${first._id}_300.png`,
  };
}

export async function getPictogram(word) {
  const url = `https://api.arasaac.org/v1/pictograms/en/search/${encodeURIComponent(word)}`;
  const raw = await fetchJson(url, {}, { allowNotFound: true, serviceName: "Pictogram" });
  return parseArasaac(raw);
}
