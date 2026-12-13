// API fetch wrapper, token refresh, and 1000-entry offline word-card cache.
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 1000;

export function createApiClient({
  baseUrl = globalThis.ReadEase.constants.API_BASE_URL,
  storageArea = globalThis.chrome?.storage?.local,
  tokenKey = globalThis.ReadEase.constants.TOKEN_STORAGE_KEY,
  wordCacheKey = globalThis.ReadEase.constants.WORD_CACHE_KEY,
  routes = globalThis.ReadEase.constants.API_ROUTES,
  fetchImpl = globalThis.fetch,
  nowFn = Date.now,
} = {}) {
  let refreshInFlight = null;

  async function readAuth() {
    const data = await storageArea.get(tokenKey);
    return data?.[tokenKey] || null;
  }

  async function writeAuth(auth) {
    if (!auth) {
      await storageArea.remove(tokenKey);
      return null;
    }
    await storageArea.set({ [tokenKey]: auth });
    return auth;
  }

  async function rawFetch(path, options = {}, token = null) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetchImpl(`${baseUrl}${path}`, { ...options, headers });
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { response, json };
  }

  async function refreshTokens() {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      const auth = await readAuth();
      if (!auth?.refreshToken) return null;
      const { response, json } = await rawFetch(routes.AUTH_REFRESH, {
        method: "POST",
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      });
      if (!response.ok || !json?.accessToken) {
        await writeAuth(null);
        return null;
      }
      return writeAuth({ ...auth, accessToken: json.accessToken, refreshToken: json.refreshToken });
    })().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  async function request(path, options = {}, allowRetry = true) {
    try {
      const auth = await readAuth();
      const { response, json } = await rawFetch(path, options, auth?.accessToken || null);
      if (response.status === 401 && allowRetry && auth?.refreshToken) {
        const updated = await refreshTokens();
        if (updated?.accessToken) return request(path, options, false);
      }
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          data: null,
          error: json?.error?.message || "Service is not available right now.",
        };
      }
      return { ok: true, status: response.status, data: json, error: null };
    } catch {
      return { ok: false, status: 0, data: null, error: "Server is unreachable right now." };
    }
  }

  async function login(path, email, password) {
    const res = await request(
      path,
      { method: "POST", body: JSON.stringify({ email, password }) },
      false
    );
    if (res.ok && res.data?.accessToken) {
      await writeAuth({
        email: res.data.user.email,
        accessToken: res.data.accessToken,
        refreshToken: res.data.refreshToken,
      });
    }
    return res;
  }

  async function logout() {
    const auth = await readAuth();
    if (auth?.accessToken) {
      await request(routes.AUTH_LOGOUT, {
        method: "POST",
        body: JSON.stringify({ refreshToken: auth.refreshToken }),
      });
    }
    await writeAuth(null);
    return { ok: true, status: 204, data: null, error: null };
  }

  async function readCacheMap() {
    const stored = await storageArea.get(wordCacheKey);
    const map = stored?.[wordCacheKey];
    return map && typeof map === "object" ? map : {};
  }

  function pruneCacheMap(map, now) {
    const entries = Object.entries(map).filter(([, item]) => now - item.savedAt < THIRTY_DAYS_MS);
    if (entries.length > MAX_CACHE_ENTRIES) {
      entries.sort((a, b) => a[1].savedAt - b[1].savedAt);
      entries.splice(0, entries.length - MAX_CACHE_ENTRIES);
    }
    return Object.fromEntries(entries);
  }

  async function getCachedWord(word) {
    const key = word.trim().toLowerCase();
    const map = await readCacheMap();
    const entry = map[key];
    if (!entry || nowFn() - entry.savedAt >= THIRTY_DAYS_MS) return null;
    return entry.data;
  }

  async function getWordCard(word) {
    const key = word.trim().toLowerCase();
    const cached = await getCachedWord(key);
    if (cached) return { ok: true, status: 200, data: cached, error: null, fromCache: true };
    const res = await request(routes.WORD.replace(":word", encodeURIComponent(key)));
    if (res.ok && res.data) {
      const map = await readCacheMap();
      map[key] = { data: res.data, savedAt: nowFn() };
      await storageArea.set({ [wordCacheKey]: pruneCacheMap(map, nowFn()) });
    }
    return res;
  }

  return { request, login, logout, readAuth, writeAuth, getCachedWord, getWordCard };
}
