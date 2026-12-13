export default [
  {
    ignores: ["**/node_modules/**", "**/dist/**", "apps/extension/lib/Readability.js"],
  },
  {
    files: ["**/*.{js,mjs,jsx}"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-undef": "error",
      "no-console": "error",
      "prefer-const": "error",
      "no-var": "error",
      eqeqeq: ["error", "always"],
    },
  },
  {
    files: ["apps/extension/shared/**/*.js", "apps/extension/content/**/*.js"],
    languageOptions: {
      sourceType: "script",
      globals: {
        chrome: "readonly",
        globalThis: "readonly",
        window: "readonly",
        document: "readonly",
        ReadEase: "writable",
        Readability: "readonly",
        MutationObserver: "readonly",
        IntersectionObserver: "readonly",
        SpeechSynthesisUtterance: "readonly",
        requestAnimationFrame: "readonly",
        getComputedStyle: "readonly",
      },
    },
  },
  {
    files: [
      "apps/extension/background/**/*.js",
      "apps/extension/popup/**/*.js",
      "apps/extension/options/**/*.js",
    ],
    languageOptions: {
      sourceType: "module",
      globals: {
        chrome: "readonly",
        globalThis: "readonly",
        window: "readonly",
        document: "readonly",
        speechSynthesis: "readonly",
        fetch: "readonly",
        URL: "readonly",
      },
    },
  },
  {
    files: ["scripts/**/*.mjs", "apps/api/**/*.js", "**/tests/**/*.js", "**/tests/**/*.mjs"],
    languageOptions: {
      globals: {
        process: "readonly",
        Buffer: "readonly",
        console: "readonly",
        fetch: "readonly",
        Response: "readonly",
        AbortController: "readonly",
        URL: "readonly",
        URLSearchParams: "readonly",
        setTimeout: "readonly",
        clearTimeout: "readonly",
        setInterval: "readonly",
        clearInterval: "readonly",
      },
    },
  },
  {
    files: ["apps/web/**/*.{js,jsx}"],
    languageOptions: {
      globals: {
        window: "readonly",
        document: "readonly",
        localStorage: "readonly",
        fetch: "readonly",
        Response: "readonly",
        Blob: "readonly",
        URL: "readonly",
        process: "readonly",
      },
    },
  },
];
