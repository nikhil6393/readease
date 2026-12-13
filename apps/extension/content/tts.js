// Read aloud using window.speechSynthesis with current-word highlighting.
(function initTts(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});
  const BTN_ID = "readease-tts-btn";
  const MARK_CLASS = "readease-word";
  let currentVoice = "";
  let currentSpeed = 1;
  let activeButton = null;
  let spans = [];
  let sawBoundary = false;

  function clearMarks() {
    for (const mark of document.querySelectorAll(`mark.${MARK_CLASS}`)) {
      const parent = mark.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
      parent.normalize();
    }
  }

  function unwrapSpans() {
    clearMarks();
    for (const entry of spans) {
      const parent = entry.span.parentNode;
      if (!parent) continue;
      parent.replaceChild(document.createTextNode(entry.span.textContent || ""), entry.span);
      parent.normalize();
    }
    spans = [];
  }

  function buildSpans(range) {
    const ancestor =
      range.commonAncestorContainer.nodeType === 3
        ? range.commonAncestorContainer.parentNode
        : range.commonAncestorContainer;
    const walker = document.createTreeWalker(ancestor, root.NodeFilter.SHOW_TEXT);
    const nodes = [];
    let node = walker.currentNode.nodeType === 3 ? walker.currentNode : walker.nextNode();
    while (node) {
      if (range.intersectsNode(node) && node.nodeValue) nodes.push(node);
      node = walker.nextNode();
    }
    let offset = 0;
    return nodes.reduce((list, textNode) => {
      const start = textNode === range.startContainer ? range.startOffset : 0;
      const end = textNode === range.endContainer ? range.endOffset : textNode.nodeValue.length;
      if (end <= start) return list;
      const slice = document.createRange();
      slice.setStart(textNode, start);
      slice.setEnd(textNode, end);
      const span = document.createElement("span");
      span.dataset.readeaseTts = "1";
      slice.surroundContents(span);
      list.push({ span, offsetStart: offset, offsetEnd: offset + (end - start) });
      offset += end - start;
      return list;
    }, []);
  }

  function highlightSpan(charStart, charEnd) {
    clearMarks();
    for (const entry of spans) {
      const textNode = entry.span.firstChild;
      if (!textNode || charEnd <= entry.offsetStart || charStart >= entry.offsetEnd) continue;
      const start = Math.max(0, charStart - entry.offsetStart);
      const end = Math.min(textNode.nodeValue.length, charEnd - entry.offsetStart);
      if (end <= start) continue;
      const range = document.createRange();
      range.setStart(textNode, start);
      range.setEnd(textNode, end);
      const mark = document.createElement("mark");
      mark.className = MARK_CLASS;
      range.surroundContents(mark);
      break;
    }
  }

  function stopSpeaking() {
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/cancel
    root.speechSynthesis?.cancel();
    unwrapSpans();
  }

  function speakSelection() {
    const selection = root.getSelection();
    const text = selection?.toString().trim();
    if (!text || !selection.rangeCount || !root.speechSynthesis) return;
    stopSpeaking();
    if (activeButton) activeButton.remove();
    activeButton = null;
    const range = selection.getRangeAt(0).cloneRange();
    spans = buildSpans(range);
    const spokenText = spans.map((item) => item.span.textContent).join("");
    if (!spokenText.trim()) return unwrapSpans();
    sawBoundary = false;
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance
    const utterance = new root.SpeechSynthesisUtterance(spokenText);
    utterance.rate = currentSpeed;
    const match = root.speechSynthesis.getVoices().find((v) => v.name === currentVoice);
    if (match) utterance.voice = match;
    utterance.addEventListener("boundary", (event) => {
      if (event.name !== "word" && typeof event.charIndex !== "number") return;
      sawBoundary = true;
      const rest = spokenText.slice(event.charIndex);
      const wordLen = event.charLength || (rest.match(/^\S+/)?.[0].length ?? 1);
      highlightSpan(event.charIndex, event.charIndex + wordLen);
    });
    utterance.addEventListener("start", () => {
      if (!sawBoundary) highlightSpan(0, spokenText.length);
    });
    utterance.addEventListener("end", stopSpeaking);
    utterance.addEventListener("error", stopSpeaking);
    root.speechSynthesis.speak(utterance);
  }

  function showButtonForSelection() {
    const selection = root.getSelection();
    if (!selection || selection.isCollapsed || !selection.toString().trim()) {
      if (activeButton) activeButton.remove();
      activeButton = null;
      return;
    }
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    if (!rect.width && !rect.height) return;
    if (!activeButton) {
      activeButton = document.createElement("button");
      activeButton.id = BTN_ID;
      activeButton.type = "button";
      activeButton.textContent = "Read aloud";
      activeButton.addEventListener("mousedown", (e) => e.preventDefault());
      activeButton.addEventListener("click", speakSelection);
      document.body.appendChild(activeButton);
    }
    activeButton.style.top = `${Math.max(8, rect.top + root.scrollY - 38)}px`;
    activeButton.style.left = `${Math.max(8, rect.left + root.scrollX)}px`;
  }

  function handleControl(action) {
    if (!root.speechSynthesis) return;
    if (action === "pause") root.speechSynthesis.pause();
    if (action === "resume") root.speechSynthesis.resume();
    if (action === "stop") stopSpeaking();
  }

  function configure(next) {
    currentVoice = next.voice || "";
    currentSpeed = next.speed || 1;
  }

  document.addEventListener("mouseup", () => root.setTimeout(showButtonForSelection, 10));
  document.addEventListener("keyup", (e) => {
    if (e.key === "Escape") return stopSpeaking();
    if (e.altKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "s")
      return speakSelection();
    showButtonForSelection();
  });

  ReadEase.tts = { configure, speakSelection, stopSpeaking, handleControl };
})(globalThis);
