// Default ReadEase settings attached to globalThis.ReadEase.
(function initDefaults(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  ReadEase.defaults = Object.freeze({
    SETTINGS: Object.freeze({
      version: 1,
      enabled: true,
      font: "lexend",
      size: 120,
      letterSpacing: 0.05,
      wordSpacing: 0.15,
      lineHeight: 1.7,
      theme: "cream",
      customBg: "#FAF6EC",
      customText: "#1A1A1A",
    }),
  });
})(globalThis);
