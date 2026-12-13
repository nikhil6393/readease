import { useState } from "react";
import { API_ROUTES } from "@readease/contracts";

export function AccountPage({ client, onDeleted }) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function downloadData() {
    setError("");
    setBusy(true);
    const res = await client.request(API_ROUTES.ACCOUNT_EXPORT);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "readease-account-export.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete(event) {
    event.preventDefault();
    if (confirmation !== "DELETE") return setError("Type DELETE to confirm account deletion.");
    setError("");
    setBusy(true);
    const res = await client.request(API_ROUTES.ACCOUNT_DELETE, {
      method: "DELETE",
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    client.clearSession();
    onDeleted();
  }

  return (
    <div className="stack">
      <h2>Account</h2>
      <p>Signed in as: {client.getEmail() || "Signed-in user"}</p>
      <div>
        <button type="button" onClick={downloadData} disabled={busy}>
          Download my data
        </button>
      </div>

      <form className="stack" onSubmit={handleDelete}>
        <h3>Delete my account</h3>
        <p>This permanently removes your account, profiles, and saved words.</p>
        <div className="field">
          <label htmlFor="delete-password">Password</label>
          <input
            id="delete-password"
            type="password"
            required
            minLength={10}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="delete-confirm">Type DELETE to confirm</label>
          <input
            id="delete-confirm"
            type="text"
            required
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
          />
        </div>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div>
          <button type="submit" disabled={busy || confirmation !== "DELETE"}>
            {busy ? "Deleting..." : "Delete my account"}
          </button>
        </div>
      </form>
    </div>
  );
}
