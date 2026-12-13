// Runtime messaging helpers attached to globalThis.ReadEase.
(function initMessages(root) {
  const ReadEase = (root.ReadEase = root.ReadEase || {});

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/runtime#method-sendMessage
  function send(type, payload) {
    return root.chrome.runtime.sendMessage({ type, payload });
  }

  // Docs: https://developer.chrome.com/docs/extensions/reference/api/tabs#method-sendMessage
  function sendToTab(tabId, type, payload) {
    return root.chrome.tabs.sendMessage(tabId, { type, payload });
  }

  ReadEase.messages = { send, sendToTab };
})(globalThis);
