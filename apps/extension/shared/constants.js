// Shared ReadEase constants attached to globalThis.ReadEase (classic script, no imports/exports).
(function initConstants(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  ReadEase.constants = Object.freeze({
    STORAGE_KEY: "readeaseSettings",
    SETTINGS_VERSION: 2,
    STYLE_ELEMENT_ID: "readease-style",
    MESSAGES: Object.freeze({
      TOGGLE_READER: "TOGGLE_READER",
      TTS_CONTROL: "TTS_CONTROL",
    }),
    LIMITS: Object.freeze({
      size: { min: 100, max: 200, step: 5 },
      letterSpacing: { min: 0, max: 0.3, step: 0.01 },
      wordSpacing: { min: 0, max: 0.6, step: 0.05 },
      lineHeight: { min: 1.2, max: 2.4, step: 0.1 },
      speed: { min: 0.5, max: 1.5, step: 0.1 },
    }),
    FONTS: Object.freeze({
      default: { label: "Default", css: "inherit" },
      opendyslexic: { label: "OpenDyslexic", css: '"OpenDyslexic", system-ui, sans-serif' },
      lexend: { label: "Lexend", css: '"Lexend", system-ui, sans-serif' },
      atkinson: {
        label: "Atkinson Hyperlegible",
        css: '"Atkinson Hyperlegible", system-ui, sans-serif',
      },
    }),
    THEMES: Object.freeze({
      cream: { label: "Cream", background: "#FAF6EC", text: "#1A1A1A" },
      pastelBlue: { label: "Pastel blue", background: "#EBF3FA", text: "#1A1A1A" },
      pastelYellow: { label: "Pastel yellow", background: "#FDF7D6", text: "#1A1A1A" },
      dark: { label: "Dark", background: "#1A1D23", text: "#F2EFE9" },
      custom: { label: "Custom", background: "#FAF6EC", text: "#1A1A1A" },
    }),
  });
})(globalThis);
