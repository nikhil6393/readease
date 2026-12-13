import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";
import { createApiClient } from "./api-client.js";
import { createSyncManager } from "./sync.js";

const { constants, settings } = globalThis.ReadEase;
const apiClient = createApiClient();
const syncManager = createSyncManager({
  apiClient,
  settingsApi: settings,
  routes: constants.API_ROUTES,
});

// Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onInstalled
chrome.runtime.onInstalled.addListener(async () => {
  const loaded = await settings.loadSettings();
  await settings.saveSettings(loaded);
});

// Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onStartup
chrome.runtime.onStartup.addListener(() => {
  syncManager.pullAndSync().catch(() => {});
});

globalThis.setInterval(
  () => {
    syncManager.pullAndSync().catch(() => {});
  },
  15 * 60 * 1000
);

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === "sync" && changes[constants.STORAGE_KEY]) {
    syncManager.schedulePush();
  }
});

// Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onMessage
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const { type, payload } = message || {};
  const routes = constants.API_ROUTES;
  const handle = async () => {
    if (type === constants.MESSAGES.AUTH_STATUS) {
      const auth = await apiClient.readAuth();
      return { ok: true, data: auth ? { email: auth.email } : null };
    }
    if (type === constants.MESSAGES.AUTH_LOGIN) {
      const res = await apiClient.login(routes.AUTH_LOGIN, payload.email, payload.password);
      if (res.ok) await syncManager.pullAndSync();
      return res;
    }
    if (type === constants.MESSAGES.AUTH_REGISTER) {
      const res = await apiClient.login(routes.AUTH_REGISTER, payload.email, payload.password);
      if (res.ok) await syncManager.pullAndSync();
      return res;
    }
    if (type === constants.MESSAGES.AUTH_LOGOUT) return apiClient.logout();
    if (type === constants.MESSAGES.SYNC_NOW) return syncManager.pullAndSync();
    return null;
  };
  handle().then(sendResponse);
  return true;
});
