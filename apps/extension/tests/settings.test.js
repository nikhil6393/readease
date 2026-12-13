import test from "node:test";
import assert from "node:assert/strict";
import "../shared/constants.js";
import "../shared/defaults.js";
import "../shared/settings.js";

const { defaults, settings } = globalThis.ReadEase;

test("default settings match Week 1 specification", () => {
  assert.deepEqual(defaults.SETTINGS, {
    version: 1,
    enabled: true,
    font: "lexend",
    size: 120,
    letterSpacing: 0.05,
    wordSpacing: 0.15,
    lineHeight: 1.7,
    theme: "cream",
    customBg: "#FAF6EC",
    customText: "#1A1A1A",
  });
});

test("migrateSettings fills missing values and clamps out-of-range fields", () => {
  const migrated = settings.migrateSettings({
    enabled: false,
    font: "unknown",
    size: 999,
    letterSpacing: -1,
    wordSpacing: 0.3,
    lineHeight: "bad",
    theme: "dark",
    customBg: "red",
    customText: "#123456",
  });

  assert.deepEqual(migrated, {
    version: 1,
    enabled: false,
    font: "lexend",
    size: 200,
    letterSpacing: 0,
    wordSpacing: 0.3,
    lineHeight: 1.7,
    theme: "dark",
    customBg: "#FAF6EC",
    customText: "#123456",
  });
});

test("migrateSettings returns defaults for null input", () => {
  assert.deepEqual(settings.migrateSettings(null), defaults.SETTINGS);
});

test("loadSettings and saveSettings read and write through the storage area", async () => {
  const store = {};
  const fakeSync = {
    async get(key) {
      return { [key]: store[key] };
    },
    async set(items) {
      Object.assign(store, items);
    },
  };

  const initial = await settings.loadSettings(fakeSync);
  assert.deepEqual(initial, defaults.SETTINGS);

  const saved = await settings.saveSettings({ font: "opendyslexic", size: 150 }, fakeSync);
  assert.equal(saved.font, "opendyslexic");
  assert.equal(saved.size, 150);

  const reloaded = await settings.loadSettings(fakeSync);
  assert.equal(reloaded.font, "opendyslexic");
  assert.equal(reloaded.size, 150);
});
