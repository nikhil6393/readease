const FONT_CSS = {
  default: "system-ui, sans-serif",
  opendyslexic: '"OpenDyslexic", system-ui, sans-serif',
  lexend: '"Lexend", system-ui, sans-serif',
  atkinson: '"Atkinson Hyperlegible", system-ui, sans-serif',
};

const THEME_CSS = {
  cream: { background: "#FAF6EC", color: "#1A1A1A" },
  pastelBlue: { background: "#EBF3FA", color: "#1A1A1A" },
  pastelYellow: { background: "#FDF7D6", color: "#1A1A1A" },
  dark: { background: "#1A1D23", color: "#F2EFE9" },
};

export function ProfileForm({
  editingId,
  name,
  style,
  error,
  busy,
  onNameChange,
  onStyleChange,
  onSubmit,
  onCancel,
}) {
  const colors =
    style.theme === "custom"
      ? { background: style.customBg, color: style.customText }
      : THEME_CSS[style.theme];

  return (
    <div className="stack">
      <form className="stack" onSubmit={onSubmit}>
        <h3>{editingId ? "Edit profile" : "Create profile"}</h3>
        <div className="field">
          <label htmlFor="profile-name">Profile name</label>
          <input
            id="profile-name"
            type="text"
            required
            maxLength={40}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="profile-font">Font</label>
          <select
            id="profile-font"
            value={style.font}
            onChange={(e) => onStyleChange({ ...style, font: e.target.value })}
          >
            <option value="default">Default</option>
            <option value="opendyslexic">OpenDyslexic</option>
            <option value="lexend">Lexend</option>
            <option value="atkinson">Atkinson Hyperlegible</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="profile-size">Font size ({style.size}%)</label>
          <input
            id="profile-size"
            type="range"
            min="100"
            max="200"
            step="5"
            value={style.size}
            onChange={(e) => onStyleChange({ ...style, size: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="profile-letter">Letter spacing ({style.letterSpacing} em)</label>
          <input
            id="profile-letter"
            type="range"
            min="0"
            max="0.3"
            step="0.01"
            value={style.letterSpacing}
            onChange={(e) => onStyleChange({ ...style, letterSpacing: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="profile-word">Word spacing ({style.wordSpacing} em)</label>
          <input
            id="profile-word"
            type="range"
            min="0"
            max="0.6"
            step="0.05"
            value={style.wordSpacing}
            onChange={(e) => onStyleChange({ ...style, wordSpacing: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="profile-line">Line height ({style.lineHeight})</label>
          <input
            id="profile-line"
            type="range"
            min="1.2"
            max="2.4"
            step="0.1"
            value={style.lineHeight}
            onChange={(e) => onStyleChange({ ...style, lineHeight: Number(e.target.value) })}
          />
        </div>
        <div className="field">
          <label htmlFor="profile-theme">Theme</label>
          <select
            id="profile-theme"
            value={style.theme}
            onChange={(e) => onStyleChange({ ...style, theme: e.target.value })}
          >
            <option value="cream">Cream</option>
            <option value="pastelBlue">Pastel blue</option>
            <option value="pastelYellow">Pastel yellow</option>
            <option value="dark">Dark</option>
            <option value="custom">Custom</option>
          </select>
        </div>
        {style.theme === "custom" && (
          <div className="row">
            <label>
              Background{" "}
              <input
                type="color"
                value={style.customBg}
                onChange={(e) => onStyleChange({ ...style, customBg: e.target.value })}
              />
            </label>
            <label>
              Text{" "}
              <input
                type="color"
                value={style.customText}
                onChange={(e) => onStyleChange({ ...style, customText: e.target.value })}
              />
            </label>
          </div>
        )}
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button type="submit" className="primary-btn" disabled={busy}>
            {busy ? "Saving..." : "Save profile"}
          </button>
          {editingId && (
            <button type="button" onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div
        className="preview"
        style={{
          fontFamily: FONT_CSS[style.font],
          fontSize: `${style.size}%`,
          letterSpacing: `${style.letterSpacing}em`,
          wordSpacing: `${style.wordSpacing}em`,
          lineHeight: style.lineHeight,
          backgroundColor: colors.background,
          color: colors.color,
        }}
      >
        Live preview: Clear spacing and calm contrast make long paragraphs easier to read.
      </div>
    </div>
  );
}
