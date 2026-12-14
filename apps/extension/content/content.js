// Applies page styles, coordinates reading aids, and toggles Reader mode.
(function initContent(root) {
  const { constants, settings, ruler, focus, tts, wordcard, hardwords } = root.ReadEase;
  const READER_ID = "readease-reader-overlay";
  const NOTICE_ID = "readease-notice";
  let currentSettings = null;
  let bypassPage = false;
  let observerTimer = null;
  let noticeTimer = null;

  function resolveTheme(style) {
    if (style.theme === "custom") return { background: style.customBg, text: style.customText };
    return constants.THEMES[style.theme] || constants.THEMES.cream;
  }

  function buildCss(style, readableLayout) {
    const font = constants.FONTS[style.font] || constants.FONTS.lexend;
    const theme = resolveTheme(style);
    const exclude =
      ":not(code):not(pre):not(kbd):not(samp):not(svg):not(svg *):not(canvas):not(video):not(img)" +
      ':not([class*="icon"]):not([class*="Icon"]):not(.fa):not(.fas):not(.far):not(.fab):not(.material-icons)';
    return [
      ":root {",
      `  --readease-font: ${font.css}; --readease-size: ${style.size}%;`,
      `  --readease-letter: ${style.letterSpacing}em; --readease-word: ${style.wordSpacing}em;`,
      `  --readease-line: ${style.lineHeight}; --readease-bg: ${theme.background}; --readease-text: ${theme.text};`,
      "}",
      "html { font-size: var(--readease-size) !important; background-color: var(--readease-bg) !important; }",
      `body, body *${exclude} {`,
      style.font !== "default" ? "  font-family: var(--readease-font) !important;" : "",
      "  letter-spacing: var(--readease-letter) !important; word-spacing: var(--readease-word) !important;",
      "  line-height: var(--readease-line) !important; color: var(--readease-text) !important;",
      "}",
      "body, main, article, section, header, nav, aside, footer, div { background-color: var(--readease-bg) !important; }",
      readableLayout
        ? "body, p, li, dd, dt, blockquote, h1, h2, h3, h4, h5, h6 { text-align: left !important; }\np, li, dd, blockquote { max-width: 65ch !important; }\na { text-decoration: underline !important; }"
        : "",
    ].join("\n");
  }

  function ensureFonts() {
    if (document.getElementById("readease-fonts") || !root.chrome?.runtime?.getURL) return;
    const style = document.createElement("style");
    style.id = "readease-fonts";
    const rule = (family, file, weight) =>
      `@font-face{font-family:"${family}";src:url("${root.chrome.runtime.getURL(`assets/fonts/${file}`)}") format("woff2");font-weight:${weight};font-style:normal;font-display:swap;}`;
    style.textContent = [
      rule("Lexend", "Lexend-Regular.woff2", 400),
      rule("Lexend", "Lexend-Bold.woff2", 700),
      rule("Atkinson Hyperlegible", "AtkinsonHyperlegible-Regular.woff2", 400),
      rule("Atkinson Hyperlegible", "AtkinsonHyperlegible-Bold.woff2", 700),
      rule("OpenDyslexic", "OpenDyslexic-Regular.woff2", 400),
      rule("OpenDyslexic", "OpenDyslexic-Bold.woff2", 700),
    ].join("");
    (document.head || document.documentElement).appendChild(style);
  }

  function applyState(active) {
    ensureFonts();
    currentSettings = active;
    const view = bypassPage
      ? { ...active, enabled: false, ruler: false, focus: false, hardWords: false }
      : active;
    ruler.setEnabled(view.ruler);
    focus.setEnabled(view.focus);
    hardwords.setEnabled(view.hardWords);
    tts.configure(view);
    const existing = document.getElementById(constants.STYLE_ELEMENT_ID);
    if (!view.enabled) {
      if (existing) existing.remove();
      return;
    }
    const { style } = settings.resolveForHost(view, root.location.hostname);
    const styleEl = existing || document.createElement("style");
    styleEl.id = constants.STYLE_ELEMENT_ID;
    if (!styleEl.isConnected) (document.head || document.documentElement).appendChild(styleEl);
    const nextCss = buildCss(style, view.readableLayout);
    if (styleEl.textContent !== nextCss) styleEl.textContent = nextCss;
  }

  function showNotice(text) {
    let el = document.getElementById(NOTICE_ID);
    if (!el) {
      el = document.createElement("div");
      el.id = NOTICE_ID;
      el.setAttribute("role", "status");
      document.documentElement.appendChild(el);
    }
    el.textContent = text;
    root.clearTimeout(noticeTimer);
    noticeTimer = root.setTimeout(() => el.remove(), 4000);
  }

  function sanitizeFragment(html) {
    const doc = new root.DOMParser().parseFromString(html, "text/html");
    for (const bad of doc.querySelectorAll("script, iframe, object, embed, style")) bad.remove();
    for (const el of doc.querySelectorAll("*")) {
      for (const attr of [...el.attributes]) {
        if (
          attr.name.startsWith("on") ||
          attr.value.trim().toLowerCase().startsWith("javascript:")
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }
    const fragment = document.createDocumentFragment();
    fragment.append(...doc.body.childNodes);
    return fragment;
  }

  function closeReader() {
    const overlay = document.getElementById(READER_ID);
    if (overlay) overlay.remove();
  }

  function toggleReader() {
    if (document.getElementById(READER_ID)) return closeReader();
    const article = new root.Readability(document.cloneNode(true)).parse();
    if (!article || !article.content) return showNotice("This page cannot be simplified.");
    const { style } = settings.resolveForHost(currentSettings, root.location.hostname);
    const theme = resolveTheme(style);
    const font = constants.FONTS[style.font] || constants.FONTS.lexend;
    const overlay = document.createElement("div");
    overlay.id = READER_ID;
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", article.title || "Reader mode");
    overlay.style.cssText = `background:${theme.background};color:${theme.text};font-family:${font.css};font-size:${style.size}%;letter-spacing:${style.letterSpacing}em;word-spacing:${style.wordSpacing}em;line-height:${style.lineHeight};`;
    const inner = document.createElement("article");
    inner.id = "readease-reader-inner";
    const bar = document.createElement("div");
    bar.id = "readease-reader-bar";
    const heading = document.createElement("h1");
    heading.textContent = article.title || "Reader mode";
    const closeBtn = document.createElement("button");
    closeBtn.id = "readease-reader-close";
    closeBtn.type = "button";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", closeReader);
    bar.append(heading, closeBtn);
    inner.append(bar, sanitizeFragment(article.content));
    overlay.appendChild(inner);
    document.body.appendChild(overlay);
    closeBtn.focus();
  }

  function isEditable(el) {
    return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") return closeReader();
    if (!event.altKey || event.ctrlKey || event.metaKey || isEditable(event.target)) return;
    const key = event.key.toLowerCase();
    if (key === "r" && currentSettings)
      settings.saveSettings({ ...currentSettings, ruler: !currentSettings.ruler });
    if (key === "f" && currentSettings)
      settings.saveSettings({ ...currentSettings, focus: !currentSettings.focus });
    if (key === "b" && currentSettings) {
      bypassPage = !bypassPage;
      applyState(currentSettings);
      showNotice(bypassPage ? "Original page shown." : "ReadEase active.");
    }
    if (key === "m") toggleReader();
  });

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#event-onMessage
  root.chrome.runtime.onMessage.addListener((message) => {
    if (message?.type === constants.MESSAGES.TOGGLE_READER) toggleReader();
    if (message?.type === constants.MESSAGES.TTS_CONTROL)
      tts.handleControl(message.payload?.action);
    if (message?.type === constants.MESSAGES.OPEN_WORD_CARD) {
      wordcard.openWordCard(message.payload?.word || "");
    }
    if (message?.type === constants.MESSAGES.OPEN_SUMMARY_CARD) {
      wordcard.openSummaryCard(message.payload?.title || "");
    }
  });

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/storage#event-onChanged
  root.chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== "sync" || !changes[constants.STORAGE_KEY]) return;
    applyState(settings.migrateSettings(changes[constants.STORAGE_KEY].newValue));
  });

  settings.loadSettings().then((loaded) => {
    applyState(loaded);
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
    const observer = new MutationObserver(() => {
      if (!currentSettings?.enabled) return;
      root.clearTimeout(observerTimer);
      observerTimer = root.setTimeout(() => applyState(currentSettings), 200);
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });
})(globalThis);
