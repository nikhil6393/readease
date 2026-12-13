import test from "node:test";
import assert from "node:assert/strict";
import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";

const { defaults, settings } = globalThis.ReadEase;

test("default settings match Week 2 specification", () => {
  assert.equal(defaults.SETTINGS.version, 2);
  assert.equal(defaults.SETTINGS.activeProfile, "Everyday");
  assert.equal(defaults.SETTINGS.profiles.length, 2);
  assert.equal(defaults.SETTINGS.profiles[1].name, "Night reading");
  assert.equal(defaults.SETTINGS.profiles[1].theme, "dark");
});

test("migrateSettings upgrades Week 1 flat settings into Everyday profile", () => {
  const migrated = settings.migrateSettings({
    version: 1,
    enabled: false,
    font: "opendyslexic",
    size: 150,
    letterSpacing: 0.1,
    wordSpacing: 0.25,
    lineHeight: 2.0,
    theme: "pastelBlue",
    customBg: "#FAF6EC",
    customText: "#1A1A1A",
  });

  assert.equal(migrated.version, 2);
  assert.equal(migrated.enabled, false);
  assert.equal(migrated.activeProfile, "Everyday");
  assert.equal(migrated.profiles[0].font, "opendyslexic");
  assert.equal(migrated.profiles[0].size, 150);
  assert.equal(migrated.profiles[0].theme, "pastelBlue");
  assert.equal(migrated.profiles[1].name, "Night reading");
});

test("migrateSettings deduplicates profiles and cleans siteOverrides", () => {
  const migrated = settings.migrateSettings({
    activeProfile: "Missing",
    profiles: [
      { name: "Work", font: "atkinson", size: 999 },
      { name: "Work", font: "lexend" },
      { name: "   " },
    ],
    siteOverrides: {
      "EN.WIKIPEDIA.ORG": { theme: "dark", size: 140 },
      "": { theme: "cream" },
    },
  });

  assert.equal(migrated.activeProfile, "Work");
  assert.equal(migrated.profiles.length, 1);
  assert.equal(migrated.profiles[0].size, 200);
  assert.equal(migrated.siteOverrides["en.wikipedia.org"].theme, "dark");
  assert.equal(Object.keys(migrated.siteOverrides).length, 1);
});

test("resolveForHost returns site override when present and active profile otherwise", () => {
  const state = settings.migrateSettings({
    activeProfile: "Night reading",
    siteOverrides: {
      "github.com": { font: "atkinson", theme: "pastelYellow" },
    },
  });

  const onGithub = settings.resolveForHost(state, "GitHub.com");
  assert.equal(onGithub.isSiteOverride, true);
  assert.equal(onGithub.style.font, "atkinson");
  assert.equal(onGithub.style.theme, "pastelYellow");

  const onWiki = settings.resolveForHost(state, "en.wikipedia.org");
  assert.equal(onWiki.isSiteOverride, false);
  assert.equal(onWiki.profileName, "Night reading");
  assert.equal(onWiki.style.theme, "dark");
});

test("loadSettings and saveSettings persist Week 2 profiles and overrides", async () => {
  const store = {};
  const fakeSync = {
    async get(key) {
      return { [key]: store[key] };
    },
    async set(items) {
      Object.assign(store, items);
    },
  };

  const next = {
    ...defaults.SETTINGS,
    ruler: true,
    focus: true,
    readableLayout: false,
    voice: "Alex",
    speed: 1.3,
  };
  await settings.saveSettings(next, fakeSync);
  const reloaded = await settings.loadSettings(fakeSync);
  assert.equal(defaults.SETTINGS.readableLayout, true);
  assert.equal(reloaded.ruler, true);
  assert.equal(reloaded.focus, true);
  assert.equal(reloaded.readableLayout, false);
  assert.equal(reloaded.voice, "Alex");
  assert.equal(reloaded.speed, 1.3);
});
