// API fetch wrapper with access token attachment and single-flight 401 refresh.
export function createApiClient({
  baseUrl = globalThis.ReadEase.constants.API_BASE_URL,
  storageArea = globalThis.chrome?.storage?.local,
  tokenKey = globalThis.ReadEase.constants.TOKEN_STORAGE_KEY,
  routes = globalThis.ReadEase.constants.API_ROUTES,
  fetchImpl = globalThis.fetch,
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

  return { request, login, logout, readAuth, writeAuth };
}
