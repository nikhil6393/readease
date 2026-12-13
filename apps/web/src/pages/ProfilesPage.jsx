import { useEffect, useState } from "react";
import { API_ROUTES } from "@readease/contracts";
import { ProfileForm } from "../components/ProfileForm.jsx";

const DEFAULT_STYLE = {
  font: "lexend",
  size: 120,
  letterSpacing: 0.05,
  wordSpacing: 0.15,
  lineHeight: 1.7,
  theme: "cream",
  customBg: "#FAF6EC",
  customText: "#1A1A1A",
};

export function ProfilesPage({ client }) {
  const [profiles, setProfiles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [style, setStyle] = useState(DEFAULT_STYLE);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadProfiles() {
    const res = await client.request(API_ROUTES.PROFILES);
    if (!res.ok) return setError(res.error);
    setProfiles(res.data.profiles || []);
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  function resetForm() {
    setEditingId(null);
    setName("");
    setStyle(DEFAULT_STYLE);
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const route = editingId
      ? API_ROUTES.PROFILE_BY_ID.replace(":id", editingId)
      : API_ROUTES.PROFILES;
    const active = editingId
      ? Boolean(profiles.find((p) => p.id === editingId)?.isActive)
      : profiles.length === 0;
    const res = await client.request(route, {
      method: editingId ? "PUT" : "POST",
      body: JSON.stringify({ name: name.trim(), settings: style, isActive: active }),
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    resetForm();
    await loadProfiles();
  }

  async function setActive(profile) {
    setError("");
    const res = await client.request(API_ROUTES.PROFILE_BY_ID.replace(":id", profile.id), {
      method: "PUT",
      body: JSON.stringify({ name: profile.name, settings: profile.settings, isActive: true }),
    });
    if (!res.ok) return setError(res.error);
    await loadProfiles();
  }

  async function duplicateProfile(profile) {
    setError("");
    const res = await client.request(API_ROUTES.PROFILES, {
      method: "POST",
      body: JSON.stringify({
        name: `${profile.name} copy`.slice(0, 40),
        settings: profile.settings,
        isActive: false,
      }),
    });
    if (!res.ok) return setError(res.error);
    await loadProfiles();
  }

  async function deleteProfile(id) {
    setError("");
    const res = await client.request(API_ROUTES.PROFILE_BY_ID.replace(":id", id), {
      method: "DELETE",
    });
    if (!res.ok) return setError(res.error);
    if (editingId === id) resetForm();
    await loadProfiles();
  }

  return (
    <div className="stack">
      <h2>Reading profiles</h2>
      <table className="table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Status</th>
            <th>Last updated</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {profiles.map((p) => (
            <tr key={p.id}>
              <td>{p.name}</td>
              <td>{p.isActive ? "Active" : "Inactive"}</td>
              <td>{new Date(p.updatedAt).toLocaleDateString()}</td>
              <td className="row">
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(p.id);
                    setName(p.name);
                    setStyle(p.settings);
                    setError("");
                  }}
                >
                  Edit
                </button>
                {!p.isActive && (
                  <button type="button" onClick={() => setActive(p)}>
                    Set active
                  </button>
                )}
                <button type="button" onClick={() => duplicateProfile(p)}>
                  Duplicate
                </button>
                <button type="button" onClick={() => deleteProfile(p.id)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ProfileForm
        editingId={editingId}
        name={name}
        style={style}
        error={error}
        busy={busy}
        onNameChange={setName}
        onStyleChange={setStyle}
        onSubmit={handleSave}
        onCancel={resetForm}
      />
    </div>
  );
}
