// Shadow DOM word card, Simple Wikipedia summary card, and translate controls.
(function initWordCard(root) {
  const { constants, messages } = root.ReadEase;
  const HOST_ID = "readease-wordcard-host";
  const CARD_CSS =
    ':host{all:initial}.card{width:320px;max-width:92vw;max-height:70vh;overflow:auto;padding:12px 16px;background:#FAF6EC;color:#1A1A1A;border:1px solid #D8D2C2;border-radius:4px;font-family:"Lexend",system-ui,sans-serif;font-size:14px;line-height:1.5;text-align:left}.head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding-bottom:8px;border-bottom:1px solid #D8D2C2}h2{margin:0;font-size:20px;font-weight:400}.sec{padding:8px 0;border-bottom:1px solid #D8D2C2}.sec:last-child{border-bottom:none}.chips{display:flex;flex-wrap:wrap;gap:4px}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}button,select{min-height:32px;padding:4px 8px;border:1px solid #D8D2C2;border-radius:4px;background:#FAF6EC;color:#1A1A1A;font:inherit;cursor:pointer}button:focus-visible,select:focus-visible{outline:2px solid #1F5FBF;outline-offset:2px}img{max-width:96px;max-height:96px;display:block}.pos{color:#1F5FBF}';
  let hostEl = null;
  let lastFocus = null;

  function mk(tag, text, cls) {
    const el = document.createElement(tag);
    if (tag === "button") el.type = "button";
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function closeCard() {
    if (hostEl) hostEl.remove();
    hostEl = null;
    if (lastFocus?.focus) lastFocus.focus();
    lastFocus = null;
  }

  function ensureCard(title, rect) {
    if (!hostEl) {
      lastFocus = document.activeElement;
      hostEl = document.createElement("div");
      hostEl.id = HOST_ID;
      hostEl.attachShadow({ mode: "open" });
      document.body.appendChild(hostEl);
    }
    const top = Math.min(root.innerHeight - 160, Math.max(8, (rect?.bottom || 40) + 6));
    const left = Math.min(root.innerWidth - 336, Math.max(8, rect?.left || 16));
    hostEl.style.cssText = `position:fixed;top:${top}px;left:${left}px;z-index:2147483647;`;
    const card = mk("div", undefined, "card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", title);
    const head = mk("div", undefined, "head");
    const closeBtn = mk("button", "Close");
    closeBtn.setAttribute("aria-label", "Close word card");
    closeBtn.addEventListener("click", closeCard);
    head.append(mk("h2", title), closeBtn);
    card.append(head, mk("p", "Loading...", "sec"));
    hostEl.shadowRoot.replaceChildren(mk("style", CARD_CSS), card);
    closeBtn.focus();
    return card;
  }

  function renderTranslate(card, sourceText) {
    const sec = mk("div", undefined, "sec");
    const row = mk("div", undefined, "row");
    const select = mk("select");
    select.setAttribute("aria-label", "Translation language");
    const langs = { hi: "Hindi", es: "Spanish", fr: "French", de: "German", ar: "Arabic" };
    for (const [code, label] of Object.entries(langs)) {
      const opt = mk("option", label);
      opt.value = code;
      select.appendChild(opt);
    }
    const btn = mk("button", "Translate");
    const out = mk("p");
    btn.addEventListener("click", async () => {
      out.textContent = "Translating...";
      const res = await messages.send(constants.MESSAGES.TRANSLATE, {
        text: sourceText.slice(0, 500),
        target: select.value,
      });
      out.textContent = res?.ok
        ? res.data.translatedText
        : "Translation is not available right now.";
    });
    row.append(select, btn);
    sec.append(row, out);
    card.appendChild(sec);
  }

  function speakFallback(word, audioUrl) {
    if (audioUrl) return new root.Audio(audioUrl).play().catch(() => speakFallback(word, null));
    if (root.speechSynthesis) root.speechSynthesis.speak(new root.SpeechSynthesisUtterance(word));
  }

  function renderExtras(card, d, rect, signedIn) {
    const synSec = mk("div", undefined, "sec chips");
    if (d.synonyms?.length) {
      for (const syn of d.synonyms.slice(0, 6)) {
        const chip = mk("button", syn);
        chip.addEventListener("click", () => openWordCard(syn, rect));
        synSec.appendChild(chip);
      }
    } else synSec.textContent = "Synonyms are not available right now.";
    card.appendChild(synSec);

    const picSec = mk("div", undefined, "sec");
    if (d.pictogramUrl) {
      const img = mk("img");
      img.src = d.pictogramUrl;
      img.alt = `Pictogram for ${d.word}`;
      picSec.appendChild(img);
    } else picSec.textContent = "Pictogram is not available right now.";
    card.appendChild(picSec);

    if (signedIn && d.meanings?.[0]?.definition) {
      const saveSec = mk("div", undefined, "sec");
      const saveBtn = mk("button", "Save word");
      saveBtn.addEventListener("click", async () => {
        const res = await messages.send(constants.MESSAGES.SAVE_WORD, {
          word: d.word,
          definition: d.meanings[0].definition.slice(0, 300),
        });
        saveBtn.textContent = res?.ok ? "Saved" : "Not available right now.";
      });
      saveSec.appendChild(saveBtn);
      card.appendChild(saveSec);
    }
  }

  function renderCardBody(card, d, rect, signedIn) {
    const headerSec = mk("div", undefined, "sec row");
    const syl = d.syllables?.parts?.length
      ? d.syllables.parts.join("·")
      : d.syllables?.count
        ? `${d.syllables.count} syllables`
        : "Syllables are not available right now.";
    const listen = mk("button", "Listen");
    listen.addEventListener("click", () => speakFallback(d.word, d.audioUrl));
    headerSec.append(mk("span", `${syl}${d.phonetic ? ` · ${d.phonetic}` : ""}`), listen);
    card.appendChild(headerSec);

    const meanSec = mk("div", undefined, "sec");
    if (d.meanings?.length) {
      for (const m of d.meanings.slice(0, 3)) {
        const p = mk("p");
        p.append(mk("strong", `${m.partOfSpeech} `, "pos"), document.createTextNode(m.definition));
        meanSec.appendChild(p);
      }
    } else meanSec.textContent = "Meanings are not available right now.";
    card.appendChild(meanSec);
    renderTranslate(card, d.meanings?.[0]?.definition || d.word);
    renderExtras(card, d, rect, signedIn);
  }

  async function openWordCard(word, rect) {
    const clean = word.trim();
    const card = ensureCard(clean, rect);
    const [wordRes, authRes] = await Promise.all([
      messages.send(constants.MESSAGES.WORD_CARD, { word: clean }),
      messages.send(constants.MESSAGES.AUTH_STATUS),
    ]);
    if (!hostEl || !card.isConnected) return;
    card.lastChild.remove();
    if (!wordRes?.ok || !wordRes.data)
      return card.appendChild(mk("p", "Word card is not available right now.", "sec"));
    renderCardBody(card, wordRes.data, rect, Boolean(authRes?.data?.email));
  }

  async function openSummaryCard(title, rect) {
    const card = ensureCard(title, rect);
    const res = await messages.send(constants.MESSAGES.SUMMARY, { title });
    if (!hostEl || !card.isConnected) return;
    card.lastChild.remove();
    if (!res?.ok || !res.data?.extract)
      return card.appendChild(mk("p", "No simple summary found.", "sec"));
    const sec = mk("div", undefined, "sec");
    sec.appendChild(mk("p", res.data.extract));
    if (res.data.thumbnail) {
      const img = document.createElement("img");
      img.src = res.data.thumbnail;
      img.alt = res.data.title;
      sec.appendChild(img);
    }
    card.appendChild(sec);
  }

  document.addEventListener("dblclick", (e) => {
    const t = e.target;
    if (
      !t ||
      t.isContentEditable ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) ||
      t.closest?.(`#${HOST_ID},#readease-writing-host`)
    )
      return;
    const sel = root.getSelection();
    const word = sel?.toString().trim();
    if (word && /^[A-Za-z'-]{1,40}$/.test(word) && sel.rangeCount)
      openWordCard(word, sel.getRangeAt(0).getBoundingClientRect());
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCard();
  });

  root.ReadEase.wordcard = { openWordCard, openSummaryCard };
})(globalThis);
