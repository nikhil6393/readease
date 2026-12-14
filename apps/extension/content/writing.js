// Shadow DOM writing helper: checks textarea/input text only on user click.
(function initWriting(root) {
  const { constants, messages } = root.ReadEase;
  const BTN_ID = "readease-writing-btn";
  const HOST_ID = "readease-writing-host";
  const BLOCKED_ATTR = /(password|pass|email|card|cc-|cvv|cvc|credit)/i;
  const PANEL_CSS = `:host{all:initial}
    .panel{width:340px;max-width:92vw;max-height:60vh;overflow:auto;padding:12px 16px;background:#FAF6EC;color:#1A1A1A;border:1px solid #D8D2C2;border-radius:4px;font-family:"Lexend",system-ui,sans-serif;font-size:14px;line-height:1.5;text-align:left}
    .head{display:flex;justify-content:space-between;align-items:center;padding-bottom:8px;border-bottom:1px solid #D8D2C2}
    h2{margin:0;font-size:16px;font-weight:400} .issue{padding:8px 0;border-bottom:1px solid #D8D2C2} .issue:last-child{border-bottom:none}
    .row{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px} mark{background:#FDF7D6;color:#1A1A1A;padding:0 2px}
    button{min-height:32px;padding:4px 8px;border:1px solid #D8D2C2;border-radius:4px;background:#FAF6EC;color:#1A1A1A;font:inherit;cursor:pointer}
    button:focus-visible{outline:2px solid #1F5FBF;outline-offset:2px}`;
  let activeField = null;
  let btnEl = null;
  let hostEl = null;

  function isEligibleField(el) {
    if (!el || !/^(TEXTAREA|INPUT)$/.test(el.tagName)) return false;
    if (el.tagName === "INPUT") {
      const type = (el.type || "text").toLowerCase();
      if (!["text", "search"].includes(type)) return false;
    }
    const meta = `${el.name || ""} ${el.id || ""} ${el.getAttribute("autocomplete") || ""}`;
    if (BLOCKED_ATTR.test(meta)) return false;
    return el.getBoundingClientRect().width > 200;
  }

  function closePanel() {
    if (hostEl) hostEl.remove();
    hostEl = null;
    if (activeField?.focus) activeField.focus();
  }

  function applyReplacement(field, matches, match, replacement) {
    const val = field.value;
    field.value = `${val.slice(0, match.offset)}${replacement}${val.slice(match.offset + match.length)}`;
    const delta = replacement.length - match.length;
    for (const other of matches) {
      if (other !== match && other.offset >= match.offset + match.length) {
        other.offset += delta;
      }
    }
    field.dispatchEvent(new root.Event("input", { bubbles: true }));
  }

  function buildIssueBox(field, matches, match) {
    const box = document.createElement("div");
    box.className = "issue";
    const snippet = document.createElement("mark");
    snippet.textContent = field.value.slice(match.offset, match.offset + match.length) || "";
    const text = document.createElement("p");
    text.append(snippet, document.createTextNode(` — ${match.message}`));
    const row = document.createElement("div");
    row.className = "row";
    for (const rep of (match.replacements || []).slice(0, 3)) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = rep;
      b.addEventListener("click", () => {
        applyReplacement(field, matches, match, rep);
        box.remove();
      });
      row.appendChild(b);
    }
    const ignoreBtn = document.createElement("button");
    ignoreBtn.type = "button";
    ignoreBtn.textContent = "Ignore";
    ignoreBtn.addEventListener("click", () => box.remove());
    row.appendChild(ignoreBtn);
    box.append(text, row);
    return box;
  }

  function renderPanel(field, rawMatches, errorMsg) {
    const matches = (rawMatches || []).map((m) => ({ ...m }));
    if (!hostEl) {
      hostEl = document.createElement("div");
      hostEl.id = HOST_ID;
      hostEl.attachShadow({ mode: "open" });
      document.body.appendChild(hostEl);
    }
    const rect = field.getBoundingClientRect();
    hostEl.style.cssText = `position:fixed;top:${Math.min(root.innerHeight - 160, Math.max(8, rect.bottom + 8))}px;left:${Math.min(root.innerWidth - 356, Math.max(8, rect.left))}px;z-index:2147483647;`;
    const style = document.createElement("style");
    style.textContent = PANEL_CSS;
    const panel = document.createElement("div");
    panel.className = "panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Writing suggestions");
    const head = document.createElement("div");
    head.className = "head";
    const h2 = document.createElement("h2");
    h2.textContent = "Writing helper";
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", closePanel);
    head.append(h2, closeBtn);
    panel.appendChild(head);

    if (errorMsg || !matches.length) {
      const msg = document.createElement("p");
      msg.textContent = errorMsg || "No issues found.";
      panel.appendChild(msg);
    } else {
      for (const m of matches) panel.appendChild(buildIssueBox(field, matches, m));
    }
    hostEl.shadowRoot.replaceChildren(style, panel);
    closeBtn.focus();
  }

  async function onCheckClick() {
    if (!activeField) return;
    const text = activeField.value.slice(0, 2000).trim();
    if (!text) return renderPanel(activeField, [], "Type some text first.");
    renderPanel(activeField, [], "Checking...");
    const res = await messages.send(constants.MESSAGES.WRITING_CHECK, { text });
    if (!res?.ok)
      return renderPanel(activeField, [], "Writing checker is not available right now.");
    renderPanel(activeField, res.data?.matches || []);
  }

  function showButton(field) {
    activeField = field;
    const rect = field.getBoundingClientRect();
    if (!btnEl) {
      btnEl = document.createElement("button");
      btnEl.id = BTN_ID;
      btnEl.type = "button";
      btnEl.textContent = "Check my writing";
      btnEl.addEventListener("mousedown", (e) => e.preventDefault());
      btnEl.addEventListener("click", onCheckClick);
      document.body.appendChild(btnEl);
    }
    btnEl.style.top = `${Math.max(8, rect.top + root.scrollY - 36)}px`;
    btnEl.style.left = `${Math.max(8, rect.right + root.scrollX - 150)}px`;
  }

  document.addEventListener("focusin", (e) => {
    if (isEligibleField(e.target)) showButton(e.target);
    else if (btnEl && !e.target.closest?.(`#${BTN_ID},#${HOST_ID}`)) {
      btnEl.remove();
      btnEl = null;
    }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && hostEl) closePanel();
  });
})(globalThis);
