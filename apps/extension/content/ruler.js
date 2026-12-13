// Fixed-position horizontal reading ruler following the cursor vertically.
(function initRuler(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});
  const RULER_ID = "readease-ruler";
  let active = false;
  let pendingY = 0;
  let rafScheduled = false;
  let rulerEl = null;

  function ensureElement() {
    if (rulerEl && rulerEl.isConnected) return rulerEl;
    rulerEl = document.getElementById(RULER_ID);
    if (!rulerEl) {
      rulerEl = document.createElement("div");
      rulerEl.id = RULER_ID;
      rulerEl.setAttribute("aria-hidden", "true");
      document.documentElement.appendChild(rulerEl);
    }
    return rulerEl;
  }

  function onMouseMove(event) {
    if (!active) return;
    pendingY = event.clientY;
    if (rafScheduled) return;
    rafScheduled = true;
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame
    root.requestAnimationFrame(() => {
      rafScheduled = false;
      if (!active) return;
      ensureElement().style.top = `${Math.max(0, pendingY - 24)}px`;
    });
  }

  function setEnabled(next) {
    active = Boolean(next);
    if (active) {
      ensureElement();
      document.addEventListener("mousemove", onMouseMove, { passive: true });
      return;
    }
    document.removeEventListener("mousemove", onMouseMove);
    if (rulerEl) {
      rulerEl.remove();
      rulerEl = null;
    }
  }

  ReadEase.ruler = { setEnabled };
})(globalThis);
