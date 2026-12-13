// Default ReadEase profiles and settings attached to globalThis.ReadEase.
(function initDefaults(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  const STYLE = Object.freeze({
    font: "lexend",
    size: 120,
    letterSpacing: 0.05,
    wordSpacing: 0.15,
    lineHeight: 1.7,
    theme: "cream",
    customBg: "#FAF6EC",
    customText: "#1A1A1A",
  });

  const PROFILES = Object.freeze([
    Object.freeze({ name: "Everyday", ...STYLE }),
    Object.freeze({ name: "Night reading", ...STYLE, theme: "dark" }),
  ]);

  ReadEase.defaults = Object.freeze({
    STYLE,
    PROFILES,
    SETTINGS: Object.freeze({
      version: 2,
      enabled: true,
      ruler: false,
      focus: false,
      hardWords: false,
      readableLayout: true,
      studyConsent: false,
      voice: "",
      speed: 1,
      activeProfile: "Everyday",
      profiles: PROFILES,
      siteOverrides: Object.freeze({}),
    }),
  });
})(globalThis);
