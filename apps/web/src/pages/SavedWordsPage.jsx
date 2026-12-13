import { useEffect, useState } from "react";
import { API_ROUTES } from "@readease/contracts";

export function SavedWordsPage({ client }) {
  const [words, setWords] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  async function loadWords() {
    const res = await client.request(API_ROUTES.WORDLIST);
    if (!res.ok) return setError(res.error);
    setWords(res.data.words || []);
  }

  useEffect(() => {
    loadWords();
  }, []);

  async function removeWord(id) {
    const res = await client.request(API_ROUTES.WORDLIST_BY_ID.replace(":id", id), {
      method: "DELETE",
    });
    if (!res.ok) return setError(res.error);
    setWords((prev) => prev.filter((item) => item.id !== id));
  }

  const visible = words.filter(
    (item) =>
      item.word.toLowerCase().includes(filter.toLowerCase()) ||
      item.definition.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="stack">
      <h2>Saved words</h2>
      <div className="field">
        <label htmlFor="word-filter">Filter words</label>
        <input
          id="word-filter"
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      <table className="table">
        <thead>
          <tr>
            <th>Word</th>
            <th>Definition</th>
            <th>Date</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((item) => (
            <tr key={item.id}>
              <td>{item.word}</td>
              <td>{item.definition}</td>
              <td>{new Date(item.createdAt).toLocaleDateString()}</td>
              <td>
                <button type="button" onClick={() => removeWord(item.id)}>
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {visible.length === 0 && <p>No saved words found.</p>}
    </div>
  );
}
