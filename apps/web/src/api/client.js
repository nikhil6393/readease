import { API_ROUTES } from "@readease/contracts";

const REFRESH_KEY = "readease_refresh_token";
const EMAIL_KEY = "readease_user_email";

// Keeps access token in memory only; refresh token uses localStorage (see docs/decisions.md).
export function createWebApiClient({
  baseUrl = import.meta.env.VITE_API_URL || "",
  storage = globalThis.localStorage,
  fetchImpl = globalThis.fetch,
} = {}) {
  let accessToken = null;
  let refreshPromise = null;

  function getEmail() {
    return storage?.getItem(EMAIL_KEY) || "";
  }

  function hasSession() {
    return Boolean(accessToken || storage?.getItem(REFRESH_KEY));
  }

  function setSession(userEmail, nextAccess, nextRefresh) {
    accessToken = nextAccess;
    if (nextRefresh) storage?.setItem(REFRESH_KEY, nextRefresh);
    if (userEmail) storage?.setItem(EMAIL_KEY, userEmail);
  }

  function clearSession() {
    accessToken = null;
    storage?.removeItem(REFRESH_KEY);
    storage?.removeItem(EMAIL_KEY);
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
    return { response, json, text };
  }

  async function refresh() {
    if (refreshPromise) return refreshPromise;
    refreshPromise = (async () => {
      const refreshToken = storage?.getItem(REFRESH_KEY);
      if (!refreshToken) return false;
      const { response, json } = await rawFetch(API_ROUTES.AUTH_REFRESH, {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
      if (!response.ok || !json?.accessToken) {
        clearSession();
        return false;
      }
      setSession(null, json.accessToken, json.refreshToken);
      return true;
    })().finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  async function request(path, options = {}, allowRetry = true) {
    try {
      if (!accessToken && storage?.getItem(REFRESH_KEY) && allowRetry) {
        await refresh();
      }
      const { response, json, text } = await rawFetch(path, options, accessToken);
      if (response.status === 401 && allowRetry && storage?.getItem(REFRESH_KEY)) {
        const refreshed = await refresh();
        if (refreshed) return request(path, options, false);
      }
      if (!response.ok) {
        return {
          ok: false,
          status: response.status,
          data: null,
          error: json?.error?.message || "Request failed.",
        };
      }
      return {
        ok: true,
        status: response.status,
        data: json !== null ? json : text || null,
        error: null,
      };
    } catch {
      return { ok: false, status: 0, data: null, error: "Server is not available right now." };
    }
  }

  async function authenticate(route, email, password) {
    const res = await request(
      route,
      { method: "POST", body: JSON.stringify({ email, password }) },
      false
    );
    if (res.ok && res.data?.accessToken) {
      setSession(res.data.user.email, res.data.accessToken, res.data.refreshToken);
    }
    return res;
  }

  async function signOut() {
    const refreshToken = storage?.getItem(REFRESH_KEY);
    if (accessToken) {
      await request(API_ROUTES.AUTH_LOGOUT, {
        method: "POST",
        body: refreshToken ? JSON.stringify({ refreshToken }) : undefined,
      });
    }
    clearSession();
  }

  return { request, authenticate, signOut, getEmail, hasSession, clearSession, setSession };
}
