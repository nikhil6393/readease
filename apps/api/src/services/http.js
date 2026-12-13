import { UpstreamError } from "../plugins/errors.js";

const TIMEOUT_MS = 6000;
const USER_AGENT = "ReadEase/0.1 (accessibility-extension)";

// Fetch JSON from an outside API with a 6s AbortController timeout.
export async function fetchJson(
  url,
  options = {},
  { allowNotFound = false, serviceName = "Service" } = {}
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      ...options,
      headers: { "User-Agent": USER_AGENT, ...(options.headers || {}) },
      signal: controller.signal,
    });
    if (allowNotFound && response.status === 404) return null;
    if (!response.ok) throw new UpstreamError(`${serviceName} is not available right now.`);
    return await response.json();
  } catch (err) {
    if (err instanceof UpstreamError) throw err;
    throw new UpstreamError(`${serviceName} is not available right now.`);
  } finally {
    clearTimeout(timer);
  }
}
