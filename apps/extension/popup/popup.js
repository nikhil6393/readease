import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";

const { defaults, settings } = globalThis.ReadEase;
const fields = [
  "enabled",
  "font",
  "size",
  "letterSpacing",
  "wordSpacing",
  "lineHeight",
  "customBg",
  "customText",
];
let current = { ...defaults.SETTINGS };

function updateOutputs(state) {
  document.getElementById("size-value").textContent = `${state.size}%`;
  document.getElementById("letterSpacing-value").textContent = `${state.letterSpacing} em`;
  document.getElementById("wordSpacing-value").textContent = `${state.wordSpacing} em`;
  document.getElementById("lineHeight-value").textContent = `${state.lineHeight}`;
}

function updateThemeButtons(activeTheme) {
  for (const button of document.querySelectorAll(".theme-btn")) {
    const selected = button.dataset.theme === activeTheme;
    button.setAttribute("aria-pressed", String(selected));
  }
  document.getElementById("custom-colors").hidden = activeTheme !== "custom";
}

function render(state) {
  current = state;
  for (const id of fields) {
    const el = document.getElementById(id);
    if (el.type === "checkbox") el.checked = Boolean(state[id]);
    else el.value = String(state[id]);
  }
  updateOutputs(state);
  updateThemeButtons(state.theme);
}

async function persist(patch) {
  const saved = await settings.saveSettings({ ...current, ...patch });
  render(saved);
}

function bindEvents() {
  for (const id of fields) {
    const el = document.getElementById(id);
    const eventName = el.type === "range" || el.type === "color" ? "input" : "change";
    el.addEventListener(eventName, () => {
      const value =
        el.type === "checkbox" ? el.checked : el.type === "range" ? Number(el.value) : el.value;
      persist({ [id]: value });
    });
  }
  for (const button of document.querySelectorAll(".theme-btn")) {
    button.addEventListener("click", () => persist({ theme: button.dataset.theme }));
  }
  document.getElementById("reset").addEventListener("click", () => persist(defaults.SETTINGS));
}

settings.loadSettings().then((loaded) => {
  render(loaded);
  bindEvents();
});
