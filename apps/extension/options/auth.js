const { constants, messages } = globalThis.ReadEase;
const byId = (id) => document.getElementById(id);

function showError(text) {
  const el = byId("auth-error");
  el.textContent = text;
  el.hidden = !text;
}

export async function refreshAuthStatus() {
  const res = await messages.send(constants.MESSAGES.AUTH_STATUS);
  const signedIn = Boolean(res?.data?.email);
  byId("auth-status").textContent = signedIn
    ? `Signed in as ${res.data.email}.`
    : "Signed out. Settings stay on this device.";
  byId("sign-in-btn").hidden = signedIn;
  byId("create-account-btn").hidden = signedIn;
  byId("sign-out-btn").hidden = !signedIn;
}

export function bindAuthEvents(onSignedIn) {
  async function submitAuth(messageType) {
    showError("");
    const email = byId("auth-email").value.trim();
    const password = byId("auth-password").value;
    const res = await messages.send(messageType, { email, password });
    if (!res?.ok) return showError(res?.error || "Sign in failed.");
    byId("auth-password").value = "";
    await onSignedIn();
    await refreshAuthStatus();
  }

  byId("auth-form").addEventListener("submit", (e) => {
    e.preventDefault();
    submitAuth(constants.MESSAGES.AUTH_LOGIN);
  });
  byId("create-account-btn").addEventListener("click", () =>
    submitAuth(constants.MESSAGES.AUTH_REGISTER)
  );
  byId("sign-out-btn").addEventListener("click", async () => {
    await messages.send(constants.MESSAGES.AUTH_LOGOUT);
    await refreshAuthStatus();
  });
}
