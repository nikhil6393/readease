import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";

const { settings } = globalThis.ReadEase;

// Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onInstalled
chrome.runtime.onInstalled.addListener(async () => {
  const loaded = await settings.loadSettings();
  await settings.saveSettings(loaded);
});
