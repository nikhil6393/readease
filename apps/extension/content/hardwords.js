// Hard-word highlighting: underlines rare 7+ letter words in visible paragraphs.
(function initHardWords(root) {
  const { constants, messages, wordcard } = root.ReadEase;
  const HARD_CLASS = "readease-hard-word";
  let observer = null;
  let enabled = false;
  let newLookups = 0;
  const pageFreqCache = new Map();

  async function lookupFrequency(word) {
    if (pageFreqCache.has(word)) return;
    const cached = await messages.send(constants.MESSAGES.WORD_CARD, { word, cachedOnly: true });
    if (cached?.data) {
      pageFreqCache.set(word, cached.data.frequency);
      return;
    }
    if (newLookups >= 100) return;
    newLookups += 1;
    const res = await messages.send(constants.MESSAGES.WORD_CARD, { word });
    pageFreqCache.set(word, res?.ok ? res.data.frequency : null);
  }

  function decorateParagraph(paragraph, hardSet) {
    const walker = document.createTreeWalker(paragraph, root.NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
    for (const node of nodes) {
      const parts = node.nodeValue.split(/(\b[A-Za-z]{7,}\b)/);
      if (parts.length < 3) continue;
      const frag = document.createDocumentFragment();
      for (const part of parts) {
        if (hardSet.has(part.toLowerCase())) {
          const span = document.createElement("span");
          span.className = HARD_CLASS;
          span.textContent = part;
          span.tabIndex = 0;
          span.setAttribute("role", "button");
          frag.appendChild(span);
        } else {
          frag.appendChild(document.createTextNode(part));
        }
      }
      node.parentNode.replaceChild(frag, node);
    }
  }

  async function processParagraph(paragraph) {
    if (!enabled || paragraph.dataset.readeaseHardChecked) return;
    paragraph.dataset.readeaseHardChecked = "1";
    const words = [
      ...new Set(
        (paragraph.textContent.match(/\b[A-Za-z]{7,}\b/g) || []).map((w) => w.toLowerCase())
      ),
    ];
    for (const word of words) await lookupFrequency(word);
    const hardSet = new Set(
      words.filter((w) => typeof pageFreqCache.get(w) === "number" && pageFreqCache.get(w) < 1)
    );
    if (enabled && hardSet.size) decorateParagraph(paragraph, hardSet);
  }

  function clearHardWords() {
    for (const span of document.querySelectorAll(`span.${HARD_CLASS}`)) {
      const parent = span.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(span.textContent || ""), span);
      parent.normalize();
    }
    for (const p of document.querySelectorAll("p[data-readease-hard-checked]")) {
      delete p.dataset.readeaseHardChecked;
    }
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (observer) observer.disconnect();
    if (!enabled) return clearHardWords();
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) processParagraph(entry.target);
    });
    for (const p of document.querySelectorAll("p")) observer.observe(p);
  }

  document.addEventListener("click", (e) => {
    const hard = e.target?.closest?.(`.${HARD_CLASS}`);
    if (hard) wordcard.openWordCard(hard.textContent, hard.getBoundingClientRect());
  });
  document.addEventListener("keydown", (e) => {
    const hard = e.target?.closest?.(`.${HARD_CLASS}`);
    if (hard && e.key === "Enter")
      wordcard.openWordCard(hard.textContent, hard.getBoundingClientRect());
  });

  root.ReadEase.hardwords = { setEnabled };
})(globalThis);
