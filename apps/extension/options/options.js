import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";
import "../shared/messages.js";
import { bindAuthEvents, refreshAuthStatus } from "./auth.js";
import { bindStudyEvents } from "./study.js";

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
const byId = (id) => document.getElementById(id);
const nowIso = () => new Date().toISOString();

function showMessage(text) {
  const el = byId("options-message");
  el.textContent = text;
  el.hidden = !text;
}

function getSelectedProfile() {
  return current.profiles.find((p) => p.name === selectedName) || current.profiles[0];
}

function renderSidebar() {
  const list = byId("profile-list");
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
  byId("selected-heading").textContent = profile.name;
  byId("rename-input").value = profile.name;
  byId("set-active-btn").disabled = profile.name === current.activeProfile;
  byId("delete-btn").disabled = current.profiles.length <= 1;
  for (const id of styleFields) byId(id).value = String(profile[id]);
  byId("size-value").textContent = `${profile.size}%`;
  byId("letterSpacing-value").textContent = `${profile.letterSpacing} em`;
  byId("wordSpacing-value").textContent = `${profile.wordSpacing} em`;
  byId("lineHeight-value").textContent = `${profile.lineHeight}`;
  byId("custom-colors").hidden = profile.theme !== "custom";
}

function renderOverrides() {
  const entries = Object.entries(current.siteOverrides);
  const body = byId("overrides-body");
  body.replaceChildren();
  byId("no-overrides").hidden = entries.length > 0;
  byId("overrides-table").hidden = entries.length === 0;
  for (const [host, style] of entries) {
    const tr = document.createElement("tr");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Remove";
    btn.addEventListener("click", () => {
      const siteOverrides = { ...current.siteOverrides };
      delete siteOverrides[host];
      persist({ ...current, siteOverrides });
    });
    for (const text of [host, style.theme, style.font]) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.appendChild(td);
    }
    const tdAct = document.createElement("td");
    tdAct.appendChild(btn);
    tr.appendChild(tdAct);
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

function uniqueCopyName(baseName) {
  let name = `${baseName} copy`;
  for (let i = 2; current.profiles.some((p) => p.name === name); i += 1)
    name = `${baseName} copy ${i}`;
  return name.slice(0, 40);
}

function bindProfileEvents() {
  byId("create-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = byId("new-name").value.trim();
    if (!name || current.profiles.some((p) => p.name === name))
      return showMessage("Enter a unique profile name.");
    showMessage("");
    byId("new-name").value = "";
    selectedName = name;
    await persist({
      ...current,
      profiles: [...current.profiles, { ...defaults.STYLE, name, updatedAt: nowIso() }],
    });
  });
  byId("rename-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const next = byId("rename-input").value.trim();
    if (!next || (next !== selectedName && current.profiles.some((p) => p.name === next)))
      return showMessage("Enter a unique profile name.");
    showMessage("");
    const activeProfile = current.activeProfile === selectedName ? next : current.activeProfile;
    const profiles = current.profiles.map((p) =>
      p.name === selectedName ? { ...p, name: next, updatedAt: nowIso() } : p
    );
    selectedName = next;
    await persist({ ...current, activeProfile, profiles });
  });
  byId("set-active-btn").addEventListener("click", () =>
    persist({ ...current, activeProfile: selectedName })
  );
  byId("duplicate-btn").addEventListener("click", () => {
    const name = uniqueCopyName(selectedName);
    selectedName = name;
    persist({
      ...current,
      profiles: [
        ...current.profiles,
        { ...getSelectedProfile(), id: undefined, name, updatedAt: nowIso() },
      ],
    });
  });
  byId("delete-btn").addEventListener("click", () => {
    if (current.profiles.length <= 1) return;
    const profiles = current.profiles.filter((p) => p.name !== selectedName);
    const activeProfile =
      current.activeProfile === selectedName ? profiles[0].name : current.activeProfile;
    selectedName = profiles[0].name;
    persist({ ...current, activeProfile, profiles });
  });
  for (const id of styleFields) {
    const el = byId(id);
    el.addEventListener(el.type === "range" || el.type === "color" ? "input" : "change", () => {
      const value = el.type === "range" ? Number(el.value) : el.value;
      const profiles = current.profiles.map((p) =>
        p.name === selectedName ? { ...p, [id]: value, updatedAt: nowIso() } : p
      );
      persist({ ...current, profiles });
    });
  }
}

Promise.all([settings.loadSettings(), refreshAuthStatus()]).then(([loaded]) => {
  current = loaded;
  selectedName = loaded.activeProfile;
  renderAll();
  bindProfileEvents();
  const syncStudyUi = bindStudyEvents(
    () => current,
    (saved) => {
      current = saved;
    }
  );
  bindAuthEvents(async () => {
    current = await settings.loadSettings();
    selectedName = current.activeProfile;
    syncStudyUi(current.studyConsent);
    renderAll();
  });
});
