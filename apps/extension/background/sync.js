// Cloud profile sync with last-write-wins conflict resolution by updatedAt.
function toMillis(iso) {
  const ms = Date.parse(iso || "");
  return Number.isFinite(ms) ? ms : 0;
}

export function extractStyle(profile) {
  return {
    font: profile.font,
    size: profile.size,
    letterSpacing: profile.letterSpacing,
    wordSpacing: profile.wordSpacing,
    lineHeight: profile.lineHeight,
    theme: profile.theme,
    customBg: profile.customBg,
    customText: profile.customText,
  };
}

export function mergeProfiles(localProfiles, remoteProfiles) {
  const remoteByName = new Map(remoteProfiles.map((p) => [p.name, p]));
  const merged = [];
  const toPush = [];

  for (const local of localProfiles) {
    const remote = remoteByName.get(local.name);
    if (!remote) {
      merged.push(local);
      toPush.push({ action: "create", profile: local });
      continue;
    }
    remoteByName.delete(local.name);
    if (toMillis(local.updatedAt) > toMillis(remote.updatedAt)) {
      merged.push({ ...local, id: remote.id });
      toPush.push({ action: "update", id: remote.id, profile: local });
    } else {
      merged.push({
        id: remote.id,
        name: remote.name,
        ...remote.settings,
        updatedAt: remote.updatedAt,
      });
    }
  }

  for (const remote of remoteByName.values()) {
    merged.push({
      id: remote.id,
      name: remote.name,
      ...remote.settings,
      updatedAt: remote.updatedAt,
    });
  }
  return { merged, toPush };
}

export function createSyncManager({ apiClient, settingsApi, routes }) {
  let pushTimer = null;
  let applyingRemote = false;

  async function pushOperations(ops, activeName) {
    for (const op of ops) {
      const payload = {
        name: op.profile.name,
        settings: extractStyle(op.profile),
        isActive: op.profile.name === activeName,
        updatedAt: op.profile.updatedAt || new Date().toISOString(),
      };
      const path =
        op.action === "update" ? routes.PROFILE_BY_ID.replace(":id", op.id) : routes.PROFILES;
      const method = op.action === "update" ? "PUT" : "POST";
      await apiClient.request(path, { method, body: JSON.stringify(payload) });
    }
  }

  async function pullAndSync() {
    const auth = await apiClient.readAuth();
    if (!auth?.accessToken) return { ok: false, skipped: true };
    const remoteRes = await apiClient.request(routes.PROFILES);
    if (!remoteRes.ok) return remoteRes;

    const current = await settingsApi.loadSettings();
    const { merged, toPush } = mergeProfiles(current.profiles, remoteRes.data.profiles || []);
    const activeRemote = (remoteRes.data.profiles || []).find((p) => p.isActive);
    const activeProfile = activeRemote ? activeRemote.name : current.activeProfile;
    applyingRemote = true;
    try {
      await settingsApi.saveSettings({ ...current, activeProfile, profiles: merged });
    } finally {
      applyingRemote = false;
    }
    await pushOperations(toPush, activeProfile);
    return { ok: true };
  }

  function schedulePush() {
    if (applyingRemote) return;
    globalThis.clearTimeout(pushTimer);
    pushTimer = globalThis.setTimeout(() => {
      pullAndSync().catch(() => {});
    }, 5000);
  }

  return { pullAndSync, schedulePush, isApplyingRemote: () => applyingRemote };
}
