import test from "node:test";
import assert from "node:assert/strict";
import { API_ROUTES } from "../../../packages/contracts/index.js";
import "../shared/constants.js";
import { createApiClient } from "../background/api-client.js";
import { mergeProfiles } from "../background/sync.js";

function makeFakeStorage(initial = {}) {
  const store = { ...initial };
  return {
    store,
    async get(key) {
      return { [key]: store[key] };
    },
    async set(items) {
      Object.assign(store, items);
    },
    async remove(key) {
      delete store[key];
    },
  };
}

test("extension API_ROUTES matches packages/contracts API_ROUTES", () => {
  for (const [key, value] of Object.entries(API_ROUTES)) {
    assert.equal(globalThis.ReadEase.constants.API_ROUTES[key], value);
  }
});

test("mergeProfiles resolves conflicts using newest updatedAt", () => {
  const baseStyle = {
    font: "lexend",
    size: 120,
    letterSpacing: 0.05,
    wordSpacing: 0.15,
    lineHeight: 1.7,
    theme: "cream",
    customBg: "#FAF6EC",
    customText: "#1A1A1A",
  };
  const local = [
    { name: "Everyday", ...baseStyle, size: 150, updatedAt: "2026-12-13T12:00:00.000Z" },
    { name: "LocalOnly", ...baseStyle, updatedAt: "2026-12-13T11:00:00.000Z" },
  ];
  const remote = [
    {
      id: "r1",
      name: "Everyday",
      settings: { ...baseStyle, size: 130 },
      updatedAt: "2026-12-13T10:00:00.000Z",
    },
    {
      id: "r2",
      name: "Night reading",
      settings: { ...baseStyle, theme: "dark" },
      updatedAt: "2026-12-13T10:00:00.000Z",
    },
  ];

  const { merged, toPush } = mergeProfiles(local, remote);
  assert.equal(merged.find((p) => p.name === "Everyday").size, 150);
  assert.equal(merged.find((p) => p.name === "Everyday").id, "r1");
  assert.equal(merged.find((p) => p.name === "Night reading").theme, "dark");
  assert.equal(toPush.length, 2);
  assert.equal(toPush[0].action, "update");
  assert.equal(toPush[1].action, "create");
});

test("apiClient refreshes expired access token once on 401 and retries", async () => {
  const storage = makeFakeStorage({
    readeaseAuth: { email: "a@b.com", accessToken: "old-access", refreshToken: "old-refresh" },
  });
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, auth: init.headers.Authorization });
    if (url.endsWith("/v1/profiles") && init.headers.Authorization === "Bearer old-access") {
      return new Response(
        JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "Expired" } }),
        { status: 401 }
      );
    }
    if (url.endsWith("/v1/auth/refresh")) {
      return new Response(
        JSON.stringify({ accessToken: "new-access", refreshToken: "new-refresh" }),
        { status: 200 }
      );
    }
    return new Response(JSON.stringify({ profiles: [] }), { status: 200 });
  };

  const client = createApiClient({
    baseUrl: "https://readease-api.example",
    storageArea: storage,
    fetchImpl: fakeFetch,
  });
  const res = await client.request("/v1/profiles");
  assert.equal(res.ok, true);
  assert.equal(calls.length, 3);
  assert.equal(storage.store.readeaseAuth.accessToken, "new-access");
  assert.equal(storage.store.readeaseAuth.refreshToken, "new-refresh");
});

test("apiClient clears tokens when refresh fails and handles network offline", async () => {
  const storage = makeFakeStorage({
    readeaseAuth: { email: "a@b.com", accessToken: "old", refreshToken: "revoked" },
  });
  const client = createApiClient({
    baseUrl: "https://readease-api.example",
    storageArea: storage,
    fetchImpl: async () =>
      new Response(JSON.stringify({ error: { message: "Revoked" } }), { status: 401 }),
  });
  const failed = await client.request("/v1/profiles");
  assert.equal(failed.ok, false);
  assert.equal(storage.store.readeaseAuth, undefined);

  const offlineClient = createApiClient({
    baseUrl: "https://readease-api.example",
    storageArea: storage,
    fetchImpl: async () => {
      throw new Error("offline");
    },
  });
  const offline = await offlineClient.request("/v1/profiles");
  assert.equal(offline.ok, false);
  assert.equal(offline.status, 0);
});

test("word card cache serves hits offline, expires after 30 days, and evicts oldest over 1000", async () => {
  let now = 1_000_000;
  let fetchCount = 0;
  const storage = makeFakeStorage();
  const client = createApiClient({
    baseUrl: "https://readease-api.example",
    storageArea: storage,
    nowFn: () => now,
    fetchImpl: async (url) => {
      fetchCount += 1;
      const word = url.split("/").pop();
      return new Response(JSON.stringify({ word, meanings: [] }), { status: 200 });
    },
  });

  const first = await client.getWordCard("Reading");
  assert.equal(first.ok, true);
  assert.equal(fetchCount, 1);

  const second = await client.getWordCard("reading");
  assert.equal(second.fromCache, true);
  assert.equal(fetchCount, 1);

  now += 31 * 24 * 60 * 60 * 1000;
  await client.getWordCard("reading");
  assert.equal(fetchCount, 2);

  for (let i = 0; i < 1005; i += 1) {
    now += 10;
    await client.getWordCard(`word${i}`);
  }
  const map = storage.store.readeaseWordCache;
  assert.equal(Object.keys(map).length, 1000);
  assert.equal(map.reading, undefined);
  assert.ok(map.word1004);
});
