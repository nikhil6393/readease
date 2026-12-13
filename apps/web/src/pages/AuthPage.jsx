import { useState } from "react";
import { API_ROUTES } from "@readease/contracts";

function AuthForm({ title, submitLabel, route, client, onSuccess }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const res = await client.authenticate(route, email.trim(), password);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    onSuccess();
  }

  return (
    <form className="stack" onSubmit={handleSubmit}>
      <h2>{title}</h2>
      <div className="field">
        <label htmlFor={`${route}-email`}>Email</label>
        <input
          id={`${route}-email`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor={`${route}-password`}>Password (10 or more characters)</label>
        <input
          id={`${route}-password`}
          type="password"
          minLength={10}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className="primary-btn" disabled={busy}>
          {busy ? "Please wait..." : submitLabel}
        </button>
      </div>
    </form>
  );
}

export function AuthPage({ client, onSuccess }) {
  return (
    <main>
      <header className="main">
        <h1>ReadEase</h1>
      </header>
      <div className="auth-grid">
        <AuthForm
          title="Sign in"
          submitLabel="Sign in"
          route={API_ROUTES.AUTH_LOGIN}
          client={client}
          onSuccess={onSuccess}
        />
        <AuthForm
          title="Create account"
          submitLabel="Create account"
          route={API_ROUTES.AUTH_REGISTER}
          client={client}
          onSuccess={onSuccess}
        />
      </div>
    </main>
  );
}
