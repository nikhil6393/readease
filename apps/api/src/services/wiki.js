import { fetchJson } from "./http.js";

// Shape verified from docs/api-samples/wiki.json.
export function parseWikiSummary(raw) {
  if (!raw || !raw.extract) return null;
  return {
    title: raw.title || "",
    extract: raw.extract,
    thumbnail: raw.thumbnail?.source || null,
  };
}

export async function getSimpleSummary(title) {
  const url = `https://simple.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
  const raw = await fetchJson(url, {}, { allowNotFound: true, serviceName: "Wikipedia" });
  return parseWikiSummary(raw);
}
