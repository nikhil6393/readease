// Settings persistence and migration; only this module accesses chrome.storage.sync.
(function initSettings(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  function clampNumber(value, bounds, fallback) {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(bounds.max, Math.max(bounds.min, num));
  }

  function validHex(value, fallback) {
    return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  }

  // Normalize and migrate any stored settings object to the current shape.
  function migrateSettings(raw) {
    const base = ReadEase.defaults.SETTINGS;
    const { FONTS, THEMES, LIMITS, SETTINGS_VERSION } = ReadEase.constants;
    const src = raw && typeof raw === "object" ? raw : {};

    return {
      version: SETTINGS_VERSION,
      enabled: typeof src.enabled === "boolean" ? src.enabled : base.enabled,
      font: Object.hasOwn(FONTS, src.font) ? src.font : base.font,
      size: clampNumber(src.size, LIMITS.size, base.size),
      letterSpacing: clampNumber(src.letterSpacing, LIMITS.letterSpacing, base.letterSpacing),
      wordSpacing: clampNumber(src.wordSpacing, LIMITS.wordSpacing, base.wordSpacing),
      lineHeight: clampNumber(src.lineHeight, LIMITS.lineHeight, base.lineHeight),
      theme: Object.hasOwn(THEMES, src.theme) ? src.theme : base.theme,
      customBg: validHex(src.customBg, base.customBg),
      customText: validHex(src.customText, base.customText),
    };
  }

  function getSyncArea(area) {
    return area || root.chrome?.storage?.sync;
  }

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage#property-sync
  async function loadSettings(area) {
    const syncArea = getSyncArea(area);
    const key = ReadEase.constants.STORAGE_KEY;
    const stored = await syncArea.get(key);
    return migrateSettings(stored?.[key]);
  }

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage#method-StorageArea-set
  async function saveSettings(next, area) {
    const syncArea = getSyncArea(area);
    const key = ReadEase.constants.STORAGE_KEY;
    const clean = migrateSettings(next);
    await syncArea.set({ [key]: clean });
    return clean;
  }

  ReadEase.settings = { migrateSettings, loadSettings, saveSettings };
})(globalThis);
