import { fetchJson } from "./http.js";

// Shape verified from docs/api-samples/languagetool.json.
export function parseLanguageTool(raw) {
  const matches = Array.isArray(raw?.matches) ? raw.matches : [];
  return matches.map((match) => ({
    offset: match.offset,
    length: match.length,
    message: match.message,
    replacements: (match.replacements || []).slice(0, 3).map((item) => item.value),
  }));
}

export async function checkText(text) {
  const body = new URLSearchParams({ text, language: "en-US" }).toString();
  const raw = await fetchJson(
    "https://api.languagetool.org/v2/check",
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    },
    { serviceName: "Writing checker" }
  );
  return parseLanguageTool(raw);
}
