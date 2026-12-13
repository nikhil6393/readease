// Shared ReadEase constants attached to globalThis.ReadEase (classic script, no imports/exports).
(function initConstants(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  ReadEase.constants = Object.freeze({
    STORAGE_KEY: "readeaseSettings",
    TOKEN_STORAGE_KEY: "readeaseAuth",
    WORD_CACHE_KEY: "readeaseWordCache",
    API_BASE_URL: "https://readease-api.example",
    SETTINGS_VERSION: 2,
    STYLE_ELEMENT_ID: "readease-style",
    API_ROUTES: Object.freeze({
      HEALTH: "/v1/health",
      AUTH_REGISTER: "/v1/auth/register",
      AUTH_LOGIN: "/v1/auth/login",
      AUTH_REFRESH: "/v1/auth/refresh",
      AUTH_LOGOUT: "/v1/auth/logout",
      PROFILES: "/v1/profiles",
      PROFILE_BY_ID: "/v1/profiles/:id",
      WORDLIST: "/v1/wordlist",
      WORDLIST_BY_ID: "/v1/wordlist/:id",
      ACCOUNT_EXPORT: "/v1/account/export",
      ACCOUNT_DELETE: "/v1/account",
      WORD: "/v1/words/:word",
      SUMMARY: "/v1/summary/:title",
      WRITING_CHECK: "/v1/writing/check",
      TRANSLATE: "/v1/translate",
    }),
    MESSAGES: Object.freeze({
      TOGGLE_READER: "TOGGLE_READER",
      TTS_CONTROL: "TTS_CONTROL",
      AUTH_REGISTER: "AUTH_REGISTER",
      AUTH_LOGIN: "AUTH_LOGIN",
      AUTH_LOGOUT: "AUTH_LOGOUT",
      AUTH_STATUS: "AUTH_STATUS",
      SYNC_NOW: "SYNC_NOW",
      WORD_CARD: "WORD_CARD",
      SUMMARY: "SUMMARY",
      WRITING_CHECK: "WRITING_CHECK",
      TRANSLATE: "TRANSLATE",
      SAVE_WORD: "SAVE_WORD",
      OPEN_WORD_CARD: "OPEN_WORD_CARD",
      OPEN_SUMMARY_CARD: "OPEN_SUMMARY_CARD",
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
