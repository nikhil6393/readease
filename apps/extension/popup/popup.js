import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";
import "../shared/messages.js";

const { constants, defaults, settings, messages } = globalThis.ReadEase;
const styleFields = [
  "font",
  "size",
  "letterSpacing",
  "wordSpacing",
  "lineHeight",
  "customBg",
  "customText",
];
const topFields = ["enabled", "ruler", "focus"];
let current = { ...defaults.SETTINGS };
let activeTabId = null;
let activeHost = "";

function renderProfiles(state) {
  const select = document.getElementById("activeProfile");
  select.replaceChildren();
  for (const profile of state.profiles) {
    const option = document.createElement("option");
    option.value = profile.name;
    option.textContent = profile.name;
    select.appendChild(option);
  }
  select.value = state.activeProfile;
}

function render(state) {
  current = state;
  renderProfiles(state);
  for (const id of topFields) document.getElementById(id).checked = Boolean(state[id]);
  const resolved = settings.resolveForHost(state, activeHost);
  const siteBox = document.getElementById("siteOverride");
  siteBox.disabled = !activeHost;
  siteBox.checked = resolved.isSiteOverride;
  document.getElementById("siteOverride-label").textContent = activeHost
    ? `Use different settings on ${activeHost}`
    : "Site override unavailable on this page";
  for (const id of styleFields) document.getElementById(id).value = String(resolved.style[id]);
  document.getElementById("size-value").textContent = `${resolved.style.size}%`;
  document.getElementById("letterSpacing-value").textContent = `${resolved.style.letterSpacing} em`;
  document.getElementById("wordSpacing-value").textContent = `${resolved.style.wordSpacing} em`;
  document.getElementById("lineHeight-value").textContent = `${resolved.style.lineHeight}`;
  for (const btn of document.querySelectorAll(".theme-btn")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.theme === resolved.style.theme));
  }
  document.getElementById("custom-colors").hidden = resolved.style.theme !== "custom";
}

function withStylePatch(patch) {
  const resolved = settings.resolveForHost(current, activeHost);
  if (resolved.isSiteOverride && activeHost) {
    return {
      ...current,
      siteOverrides: { ...current.siteOverrides, [activeHost]: { ...resolved.style, ...patch } },
    };
  }
  const profiles = current.profiles.map((p) =>
    p.name === current.activeProfile ? { ...p, ...patch } : p
  );
  return { ...current, profiles };
}

async function persist(next) {
  render(await settings.saveSettings(next));
}

function toggleSiteOverride(checked) {
  if (!activeHost) return;
  const siteOverrides = { ...current.siteOverrides };
  if (checked) siteOverrides[activeHost] = { ...settings.resolveForHost(current, "").style };
  else delete siteOverrides[activeHost];
  persist({ ...current, siteOverrides });
}

function bindEvents() {
  for (const id of topFields) {
    document
      .getElementById(id)
      .addEventListener("change", (e) => persist({ ...current, [id]: e.target.checked }));
  }
  document
    .getElementById("activeProfile")
    .addEventListener("change", (e) => persist({ ...current, activeProfile: e.target.value }));
  document
    .getElementById("siteOverride")
    .addEventListener("change", (e) => toggleSiteOverride(e.target.checked));
  document
    .getElementById("openOptions")
    .addEventListener("click", () => globalThis.chrome.runtime.openOptionsPage());
  document.getElementById("readerMode").addEventListener("click", async () => {
    const status = document.getElementById("popup-status");
    try {
      await messages.sendToTab(activeTabId, constants.MESSAGES.TOGGLE_READER);
      status.hidden = true;
    } catch {
      status.textContent = "Reader mode is not available on this page.";
      status.hidden = false;
    }
  });
  for (const id of styleFields) {
    const el = document.getElementById(id);
    el.addEventListener(el.type === "range" || el.type === "color" ? "input" : "change", () => {
      persist(withStylePatch({ [id]: el.type === "range" ? Number(el.value) : el.value }));
    });
  }
  for (const btn of document.querySelectorAll(".theme-btn")) {
    btn.addEventListener("click", () => persist(withStylePatch({ theme: btn.dataset.theme })));
  }
  document
    .getElementById("reset")
    .addEventListener("click", () => persist(withStylePatch(defaults.STYLE)));
}

async function init() {
  // Docs: https://developer.chrome.com/docs/extensions/reference/api/tabs#method-query
  const [tab] = await globalThis.chrome.tabs.query({ active: true, currentWindow: true });
  activeTabId = tab?.id ?? null;
  if (tab?.url && /^https?:/.test(tab.url)) activeHost = new URL(tab.url).hostname.toLowerCase();
  render(await settings.loadSettings());
  bindEvents();
}

init();
