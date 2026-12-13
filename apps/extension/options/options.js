import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";

const { defaults, settings } = globalThis.ReadEase;
const styleFields = [
  "font",
  "size",
  "letterSpacing",
  "wordSpacing",
  "lineHeight",
  "theme",
  "customBg",
  "customText",
];
let current = { ...defaults.SETTINGS };
let selectedName = current.activeProfile;

function showMessage(text) {
  const el = document.getElementById("options-message");
  el.textContent = text;
  el.hidden = !text;
}

function getSelectedProfile() {
  return current.profiles.find((p) => p.name === selectedName) || current.profiles[0];
}

function renderSidebar() {
  const list = document.getElementById("profile-list");
  list.replaceChildren();
  for (const profile of current.profiles) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "profile-btn";
    btn.textContent =
      profile.name === current.activeProfile ? `${profile.name} (active)` : profile.name;
    btn.setAttribute("aria-current", String(profile.name === selectedName));
    btn.addEventListener("click", () => {
      selectedName = profile.name;
      renderAll();
    });
    li.appendChild(btn);
    list.appendChild(li);
  }
}

function renderEditor() {
  const profile = getSelectedProfile();
  selectedName = profile.name;
  document.getElementById("selected-heading").textContent = profile.name;
  document.getElementById("rename-input").value = profile.name;
  document.getElementById("set-active-btn").disabled = profile.name === current.activeProfile;
  document.getElementById("delete-btn").disabled = current.profiles.length <= 1;
  for (const id of styleFields) document.getElementById(id).value = String(profile[id]);
  document.getElementById("size-value").textContent = `${profile.size}%`;
  document.getElementById("letterSpacing-value").textContent = `${profile.letterSpacing} em`;
  document.getElementById("wordSpacing-value").textContent = `${profile.wordSpacing} em`;
  document.getElementById("lineHeight-value").textContent = `${profile.lineHeight}`;
  document.getElementById("custom-colors").hidden = profile.theme !== "custom";
}

function renderOverrides() {
  const entries = Object.entries(current.siteOverrides);
  const body = document.getElementById("overrides-body");
  body.replaceChildren();
  document.getElementById("no-overrides").hidden = entries.length > 0;
  document.getElementById("overrides-table").hidden = entries.length === 0;
  for (const [host, style] of entries) {
    const tr = document.createElement("tr");
    const tdHost = document.createElement("td");
    tdHost.textContent = host;
    const tdTheme = document.createElement("td");
    tdTheme.textContent = style.theme;
    const tdFont = document.createElement("td");
    tdFont.textContent = style.font;
    const tdAct = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Remove";
    btn.addEventListener("click", async () => {
      const siteOverrides = { ...current.siteOverrides };
      delete siteOverrides[host];
      await persist({ ...current, siteOverrides });
    });
    tdAct.appendChild(btn);
    tr.append(tdHost, tdTheme, tdFont, tdAct);
    body.appendChild(tr);
  }
}

function renderAll() {
  renderSidebar();
  renderEditor();
  renderOverrides();
}

async function persist(next) {
  current = await settings.saveSettings(next);
  renderAll();
}

function createUniqueName(baseName) {
  let candidate = `${baseName} copy`;
  let count = 2;
  while (current.profiles.some((p) => p.name === candidate)) {
    candidate = `${baseName} copy ${count}`;
    count += 1;
  }
  return candidate.slice(0, 40);
}

function bindEvents() {
  document.getElementById("create-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const input = document.getElementById("new-name");
    const name = input.value.trim();
    if (!name || current.profiles.some((p) => p.name === name)) {
      return showMessage("Enter a unique profile name.");
    }
    showMessage("");
    input.value = "";
    selectedName = name;
    await persist({ ...current, profiles: [...current.profiles, { ...defaults.STYLE, name }] });
  });

  document.getElementById("rename-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nextName = document.getElementById("rename-input").value.trim();
    if (
      !nextName ||
      (nextName !== selectedName && current.profiles.some((p) => p.name === nextName))
    ) {
      return showMessage("Enter a unique profile name.");
    }
    showMessage("");
    const profiles = current.profiles.map((p) =>
      p.name === selectedName ? { ...p, name: nextName } : p
    );
    const activeProfile = current.activeProfile === selectedName ? nextName : current.activeProfile;
    selectedName = nextName;
    await persist({ ...current, activeProfile, profiles });
  });

  document
    .getElementById("set-active-btn")
    .addEventListener("click", () => persist({ ...current, activeProfile: selectedName }));
  document.getElementById("duplicate-btn").addEventListener("click", () => {
    const copyName = createUniqueName(selectedName);
    const base = getSelectedProfile();
    selectedName = copyName;
    persist({ ...current, profiles: [...current.profiles, { ...base, name: copyName }] });
  });
  document.getElementById("delete-btn").addEventListener("click", () => {
    if (current.profiles.length <= 1) return;
    const profiles = current.profiles.filter((p) => p.name !== selectedName);
    const activeProfile =
      current.activeProfile === selectedName ? profiles[0].name : current.activeProfile;
    selectedName = profiles[0].name;
    persist({ ...current, activeProfile, profiles });
  });

  for (const id of styleFields) {
    const el = document.getElementById(id);
    el.addEventListener(el.type === "range" || el.type === "color" ? "input" : "change", () => {
      const value = el.type === "range" ? Number(el.value) : el.value;
      const profiles = current.profiles.map((p) =>
        p.name === selectedName ? { ...p, [id]: value } : p
      );
      persist({ ...current, profiles });
    });
  }
}

settings.loadSettings().then((loaded) => {
  current = loaded;
  selectedName = loaded.activeProfile;
  renderAll();
  bindEvents();
});
