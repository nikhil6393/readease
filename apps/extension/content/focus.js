// Focus mode: dims paragraphs, list items, and headings except the active block.
(function initFocus(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});
  const ON_CLASS = "readease-focus-on";
  const ACTIVE_CLASS = "readease-focus-active";
  const SELECTOR = "p, li, h1, h2, h3, h4, h5, h6";
  let active = false;
  let activeEl = null;

  function setActiveElement(target) {
    const block = target?.closest ? target.closest(SELECTOR) : null;
    if (block === activeEl) return;
    if (activeEl) activeEl.classList.remove(ACTIVE_CLASS);
    activeEl = block;
    if (activeEl) activeEl.classList.add(ACTIVE_CLASS);
  }

  function onPointerOrFocus(event) {
    if (active) setActiveElement(event.target);
  }

  function clearActiveElement() {
    if (activeEl) activeEl.classList.remove(ACTIVE_CLASS);
    activeEl = null;
  }

  function setEnabled(next) {
    active = Boolean(next);
    document.documentElement.classList.toggle(ON_CLASS, active);
    if (active) {
      document.addEventListener("mouseover", onPointerOrFocus, { passive: true });
      document.addEventListener("focusin", onPointerOrFocus);
      document.addEventListener("mouseleave", clearActiveElement);
      return;
    }
    document.removeEventListener("mouseover", onPointerOrFocus);
    document.removeEventListener("focusin", onPointerOrFocus);
    document.removeEventListener("mouseleave", clearActiveElement);
    clearActiveElement();
  }

  ReadEase.focus = { setEnabled };
})(globalThis);
