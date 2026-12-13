// Settings persistence, Week 1->2 migration, and per-site resolution.
(function initSettings(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  function clampNumber(value, bounds, fallback) {
    const num = Number(value);
    return Number.isFinite(num) ? Math.min(bounds.max, Math.max(bounds.min, num)) : fallback;
  }

  function validHex(value, fallback) {
    return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
  }

  function migrateStyle(raw) {
    const base = ReadEase.defaults.STYLE;
    const { FONTS, THEMES, LIMITS } = ReadEase.constants;
    const src = raw && typeof raw === "object" ? raw : {};
    return {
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

  function migrateProfiles(raw) {
    const defaults = ReadEase.defaults.PROFILES.map((item) => ({ ...item }));
    if (Array.isArray(raw.profiles) && raw.profiles.length > 0) {
      const seen = new Set();
      const cleaned = [];
      for (const item of raw.profiles) {
        const name = typeof item?.name === "string" ? item.name.trim().slice(0, 40) : "";
        if (!name || seen.has(name)) continue;
        seen.add(name);
        const profile = { name, ...migrateStyle(item) };
        if (typeof item.id === "string" && item.id) profile.id = item.id;
        if (typeof item.updatedAt === "string" && item.updatedAt)
          profile.updatedAt = item.updatedAt;
        cleaned.push(profile);
      }
      if (cleaned.length > 0) return cleaned;
    }
    if (raw.font || raw.size || raw.theme) {
      defaults[0] = { name: "Everyday", ...migrateStyle(raw) };
    }
    return defaults;
  }

  function migrateOverrides(rawOverrides) {
    const clean = {};
    if (!rawOverrides || typeof rawOverrides !== "object" || Array.isArray(rawOverrides)) {
      return clean;
    }
    for (const [host, value] of Object.entries(rawOverrides)) {
      const key = host.trim().toLowerCase();
      if (key && value && typeof value === "object") clean[key] = migrateStyle(value);
    }
    return clean;
  }

  function migrateSettings(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const profiles = migrateProfiles(src);
    const hasActive = profiles.some((item) => item.name === src.activeProfile);
    return {
      version: ReadEase.constants.SETTINGS_VERSION,
      enabled: typeof src.enabled === "boolean" ? src.enabled : true,
      ruler: typeof src.ruler === "boolean" ? src.ruler : false,
      focus: typeof src.focus === "boolean" ? src.focus : false,
      hardWords: typeof src.hardWords === "boolean" ? src.hardWords : false,
      readableLayout: typeof src.readableLayout === "boolean" ? src.readableLayout : true,
      studyConsent: typeof src.studyConsent === "boolean" ? src.studyConsent : false,
      voice: typeof src.voice === "string" ? src.voice : "",
      speed: clampNumber(src.speed, ReadEase.constants.LIMITS.speed, 1),
      activeProfile: hasActive ? src.activeProfile : profiles[0].name,
      profiles,
      siteOverrides: migrateOverrides(src.siteOverrides),
    };
  }

  function resolveForHost(settings, hostname) {
    const host = typeof hostname === "string" ? hostname.trim().toLowerCase() : "";
    const override = host && settings.siteOverrides?.[host];
    const profile =
      settings.profiles.find((item) => item.name === settings.activeProfile) ||
      settings.profiles[0];
    return {
      style: override || profile,
      isSiteOverride: Boolean(override),
      profileName: profile.name,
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

  ReadEase.settings = {
    migrateStyle,
    migrateSettings,
    resolveForHost,
    loadSettings,
    saveSettings,
  };
})(globalThis);
