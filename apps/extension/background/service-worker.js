import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";
import { createApiClient } from "./api-client.js";
import { createSyncManager } from "./sync.js";

const { constants, settings } = globalThis.ReadEase;
const MENU_ID = "readease-explain-simply";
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
  // Docs: https://developer.chrome.com/docs/extensions/reference/api/contextMenus#method-create
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_ID,
      title: "Explain simply with ReadEase",
      contexts: ["selection"],
    });
  });
});

// Docs: https://developer.chrome.com/docs/extensions/reference/api/contextMenus#event-onClicked
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== MENU_ID || !tab?.id) return;
  const text = (info.selectionText || "").trim();
  if (!text) return;
  const isSingleWord = /^[A-Za-z'-]{1,40}$/.test(text);
  const type = isSingleWord
    ? constants.MESSAGES.OPEN_WORD_CARD
    : constants.MESSAGES.OPEN_SUMMARY_CARD;
  const payload = isSingleWord ? { word: text } : { title: text.slice(0, 100) };
  chrome.tabs.sendMessage(tab.id, { type, payload }).catch(() => {});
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
  if (areaName === "sync" && changes[constants.STORAGE_KEY]) syncManager.schedulePush();
});

async function handleAuth(type, payload) {
  const routes = constants.API_ROUTES;
  const M = constants.MESSAGES;
  if (type === M.AUTH_STATUS) {
    const auth = await apiClient.readAuth();
    return { ok: true, data: auth ? { email: auth.email } : null };
  }
  if (type === M.AUTH_LOGOUT) return apiClient.logout();
  if (!payload?.email || !payload?.password)
    return { ok: false, error: "Email and password are required." };
  const route = type === M.AUTH_REGISTER ? routes.AUTH_REGISTER : routes.AUTH_LOGIN;
  const res = await apiClient.login(route, payload.email, payload.password);
  if (res.ok) await syncManager.pullAndSync();
  return res;
}

async function handleMessage(message) {
  const { type, payload } = message || {};
  const routes = constants.API_ROUTES;
  const M = constants.MESSAGES;
  if ([M.AUTH_STATUS, M.AUTH_LOGIN, M.AUTH_REGISTER, M.AUTH_LOGOUT].includes(type))
    return handleAuth(type, payload);
  if (type === M.SYNC_NOW) return syncManager.pullAndSync();
  if (type === M.WORD_CARD) {
    if (!payload?.word) return { ok: false, error: "Word is required." };
    return payload.cachedOnly
      ? { ok: true, data: await apiClient.getCachedWord(payload.word) }
      : apiClient.getWordCard(payload.word);
  }
  if (type === M.SUMMARY)
    return payload?.title
      ? apiClient.request(routes.SUMMARY.replace(":title", encodeURIComponent(payload.title)))
      : { ok: false, error: "Title is required." };
  if (type === M.WRITING_CHECK)
    return payload?.text
      ? apiClient.request(routes.WRITING_CHECK, {
          method: "POST",
          body: JSON.stringify({ text: payload.text }),
        })
      : { ok: false, error: "Text is required." };
  if (type === M.TRANSLATE)
    return payload?.text && payload?.target
      ? apiClient.request(routes.TRANSLATE, { method: "POST", body: JSON.stringify(payload) })
      : { ok: false, error: "Text and target language are required." };
  if (type === M.SAVE_WORD)
    return payload?.word && payload?.definition
      ? apiClient.request(routes.WORDLIST, { method: "POST", body: JSON.stringify(payload) })
      : { ok: false, error: "Word and definition are required." };
  if (type === M.STUDY_CONSENT)
    return apiClient.request(routes.STUDY_CONSENT, {
      method: "POST",
      body: JSON.stringify({ consent: Boolean(payload?.consent) }),
    });
  if (type === M.STUDY_RATING)
    return apiClient.request(routes.STUDY_RATINGS, {
      method: "POST",
      body: JSON.stringify(payload),
    });
  return null;
}

// Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onMessage
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then(sendResponse)
    .catch(() => sendResponse({ ok: false, error: "Service is not available right now." }));
  return true;
});
