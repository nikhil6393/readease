const { constants, messages, settings } = globalThis.ReadEase;
const byId = (id) => document.getElementById(id);

function setStatus(text) {
  const el = byId("study-status");
  el.textContent = text;
  el.hidden = !text;
}

export function bindStudyEvents(getCurrent, onSaved) {
  const consentBox = byId("study-consent");
  const form = byId("study-form");

  function syncUi(consented) {
    consentBox.checked = Boolean(consented);
    form.hidden = !consented;
  }

  syncUi(getCurrent().studyConsent);

  consentBox.addEventListener("change", async () => {
    setStatus("");
    const consent = consentBox.checked;
    const res = await messages.send(constants.MESSAGES.STUDY_CONSENT, { consent });
    if (!res?.ok) {
      consentBox.checked = !consent;
      return setStatus(res?.error || "Sign in to join the reading study.");
    }
    const saved = await settings.saveSettings({ ...getCurrent(), studyConsent: consent });
    onSaved(saved);
    syncUi(consent);
    setStatus(consent ? "Study consent saved." : "Study consent withdrawn.");
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setStatus("");
    const current = getCurrent();
    const profile =
      current.profiles.find((p) => p.name === current.activeProfile) || current.profiles[0];
    const res = await messages.send(constants.MESSAGES.STUDY_RATING, {
      font: profile.font,
      theme: profile.theme,
      comfortScore: Number(byId("study-comfort").value),
      readingSeconds: Number(byId("study-seconds").value),
    });
    setStatus(
      res?.ok ? "Rating submitted anonymously." : res?.error || "Rating could not be sent."
    );
  });

  return syncUi;
}
