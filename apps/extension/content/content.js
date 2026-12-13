// Injects and updates ReadEase reading styles on the active web page.
(function initContent(root) {
  const { constants, settings } = root.ReadEase;
  let currentSettings = null;
  let observerTimer = null;

  function resolveTheme(active) {
    if (active.theme === "custom") {
      return { background: active.customBg, text: active.customText };
    }
    return constants.THEMES[active.theme] || constants.THEMES.cream;
  }

  function buildCss(active) {
    const font = constants.FONTS[active.font] || constants.FONTS.lexend;
    const theme = resolveTheme(active);
    const exclude =
      ":not(code):not(pre):not(kbd):not(samp):not(svg):not(svg *):not(canvas):not(video):not(img)" +
      ':not([class*="icon"]):not([class*="Icon"]):not(.fa):not(.fas):not(.far):not(.fab):not(.material-icons)';

    return [
      ":root {",
      `  --readease-font: ${font.css};`,
      `  --readease-size: ${active.size}%;`,
      `  --readease-letter: ${active.letterSpacing}em;`,
      `  --readease-word: ${active.wordSpacing}em;`,
      `  --readease-line: ${active.lineHeight};`,
      `  --readease-bg: ${theme.background};`,
      `  --readease-text: ${theme.text};`,
      "}",
      `html { font-size: var(--readease-size) !important; background-color: var(--readease-bg) !important; }`,
      `body, body *${exclude} {`,
      active.font !== "default" ? "  font-family: var(--readease-font) !important;" : "",
      "  letter-spacing: var(--readease-letter) !important;",
      "  word-spacing: var(--readease-word) !important;",
      "  line-height: var(--readease-line) !important;",
      "  color: var(--readease-text) !important;",
      "}",
      "body, main, article, section, header, nav, aside, footer, div {",
      "  background-color: var(--readease-bg) !important;",
      "}",
    ].join("\n");
  }

  function removeStyle() {
    const existing = document.getElementById(constants.STYLE_ELEMENT_ID);
    if (existing) existing.remove();
  }

  function applyStyle(active) {
    currentSettings = active;
    if (!active.enabled) {
      removeStyle();
      return;
    }
    let styleEl = document.getElementById(constants.STYLE_ELEMENT_ID);
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = constants.STYLE_ELEMENT_ID;
      (document.head || document.documentElement).appendChild(styleEl);
    }
    const nextCss = buildCss(active);
    if (styleEl.textContent !== nextCss) styleEl.textContent = nextCss;
  }

  function watchDomChanges() {
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
    const observer = new MutationObserver(() => {
      if (!currentSettings?.enabled) return;
      root.clearTimeout(observerTimer);
      observerTimer = root.setTimeout(() => applyStyle(currentSettings), 200);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage#event-onChanged
  root.chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync" || !changes[constants.STORAGE_KEY]) return;
    applyStyle(settings.migrateSettings(changes[constants.STORAGE_KEY].newValue));
  });

  settings.loadSettings().then((loaded) => {
    applyStyle(loaded);
    watchDomChanges();
  });
})(globalThis);
