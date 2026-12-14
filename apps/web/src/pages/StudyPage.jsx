import { useState } from "react";
import { API_ROUTES } from "@readease/contracts";

const PASSAGES = [
  {
    condition: "baseline",
    label: "Passage A (Standard layout)",
    font: "default",
    text: "Honeybees navigate between flowers and their hive using the position of the sun as a compass. Even on cloudy days, specialized light receptors in their eyes detect ultraviolet patterns in the sky. Back inside the dark hive, forager bees perform a figure-eight waggle dance whose angle and duration tell nestmates both the direction and distance to rich nectar sources.",
    question: "How do forager bees share distance to nectar inside the hive?",
    options: [
      "By wing sound pitch",
      "Through the duration of the waggle dance",
      "By leaving scent drops",
    ],
    answer: 1,
    style: { fontFamily: "system-ui, sans-serif", fontSize: "14px", lineHeight: 1.35 },
  },
  {
    condition: "readease",
    label: "Passage B (ReadEase layout)",
    font: "lexend",
    text: "Deep ocean trenches form where one tectonic plate slides slowly beneath another into Earth's mantle. Despite crushing water pressure and freezing darkness, hydrothermal vents along nearby ridges support dense colonies of tube worms and shrimp. Microbes near those vents convert dissolved minerals into chemical energy, building an entire food web without any sunlight.",
    question: "What powers the food web near deep ocean vents?",
    options: ["Microbes using dissolved minerals", "Filtered moonlight", "Warm surface currents"],
    answer: 0,
    style: {
      fontFamily: '"Lexend", system-ui, sans-serif',
      fontSize: "18px",
      lineHeight: 1.7,
      letterSpacing: "0.05em",
      wordSpacing: "0.15em",
      maxWidth: "65ch",
    },
  },
];

export function calcWpm(wordCount, seconds) {
  return seconds > 0 ? Math.round((wordCount * 60) / seconds) : 0;
}

function PassageStep({ passage, onDone }) {
  const [startedAt, setStartedAt] = useState(null);
  const [seconds, setSeconds] = useState(null);
  const [choice, setChoice] = useState("0");
  const [comfort, setComfort] = useState("4");
  const wordCount = passage.text.trim().split(/\s+/).length;

  return (
    <div className="preview stack">
      <h3>{passage.label}</h3>
      {!startedAt && (
        <button type="button" onClick={() => setStartedAt(Date.now())}>
          Start reading
        </button>
      )}
      {startedAt && seconds === null && (
        <>
          <p style={passage.style}>{passage.text}</p>
          <button
            type="button"
            onClick={() => setSeconds(Math.max(1, Math.round((Date.now() - startedAt) / 1000)))}
          >
            Finish reading
          </button>
        </>
      )}
      {seconds !== null && (
        <div className="stack">
          <p>
            Time: {seconds} s ({calcWpm(wordCount, seconds)} WPM)
          </p>
          <label className="field">
            {passage.question}
            <select value={choice} onChange={(e) => setChoice(e.target.value)}>
              {passage.options.map((opt, idx) => (
                <option key={opt} value={String(idx)}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Comfort score (1 to 5)
            <select value={comfort} onChange={(e) => setComfort(e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n} value={String(n)}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() =>
              onDone({
                condition: passage.condition,
                font: passage.font,
                theme: "cream",
                comfortScore: Number(comfort),
                readingSeconds: seconds,
                wordCount,
                comprehensionCorrect: Number(choice) === passage.answer,
              })
            }
          >
            Save passage result
          </button>
        </div>
      )}
    </div>
  );
}

export function StudyPage({ client }) {
  const [consented, setConsented] = useState(false);
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("");
  const currentPassage = PASSAGES[results.length] || null;

  async function toggleConsent(next) {
    setStatus("");
    const res = await client.request(API_ROUTES.STUDY_CONSENT, {
      method: "POST",
      body: JSON.stringify({ consent: next }),
    });
    if (!res.ok) return setStatus(res.error);
    setConsented(next);
  }

  async function recordPassage(entry) {
    setStatus("");
    const res = await client.request(API_ROUTES.STUDY_RATINGS, {
      method: "POST",
      body: JSON.stringify(entry),
    });
    if (!res.ok) return setStatus(res.error);
    setResults((prev) => [
      ...prev,
      { ...entry, wpm: calcWpm(entry.wordCount, entry.readingSeconds) },
    ]);
  }

  async function downloadCsv() {
    const res = await client.request(`${API_ROUTES.STUDY_EXPORT}?format=csv`);
    if (!res.ok) return setStatus(res.error);
    const url = URL.createObjectURL(new Blob([res.data || ""], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "readease-study.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="stack">
      <h2>Reading study</h2>
      <p>
        Timed A/B passages store anonymous speed, comprehension, and comfort rows without user IDs.
      </p>
      <label className="row">
        <input
          type="checkbox"
          checked={consented}
          onChange={(e) => toggleConsent(e.target.checked)}
        />
        I agree to submit anonymous reading measurements
      </label>
      {status && <p role="alert">{status}</p>}
      {consented && currentPassage && (
        <PassageStep
          key={currentPassage.condition}
          passage={currentPassage}
          onDone={recordPassage}
        />
      )}
      {results.length === PASSAGES.length && (
        <div className="preview stack">
          <h3>Session summary</h3>
          {results.map((r) => (
            <p key={r.condition}>
              {r.condition}: {r.wpm} WPM · comfort {r.comfortScore}/5 · answer{" "}
              {r.comprehensionCorrect ? "correct" : "incorrect"}
            </p>
          ))}
          <button type="button" onClick={() => setResults([])}>
            Run again
          </button>
        </div>
      )}
      <div>
        <button type="button" onClick={downloadCsv}>
          Export CSV
        </button>
      </div>
    </div>
  );
}
