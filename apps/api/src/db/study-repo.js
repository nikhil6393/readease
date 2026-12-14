import crypto from "node:crypto";

// Database queries for opt-in study consent and anonymous ratings (no user_id on ratings).
export function createStudyRepo(pool) {
  async function setConsent(userId, consent) {
    if (consent) {
      await pool.query(
        `INSERT INTO study_consents (user_id, consented_at, withdrawn_at)
         VALUES ($1, now(), NULL)
         ON CONFLICT (user_id) DO UPDATE
         SET consented_at = now(), withdrawn_at = NULL`,
        [userId]
      );
    } else {
      await pool.query(
        `INSERT INTO study_consents (user_id, consented_at, withdrawn_at)
         VALUES ($1, now(), now())
         ON CONFLICT (user_id) DO UPDATE
         SET withdrawn_at = now()`,
        [userId]
      );
    }
    return { consent };
  }

  async function hasConsent(userId) {
    const { rows } = await pool.query(
      `SELECT 1 FROM study_consents WHERE user_id = $1 AND withdrawn_at IS NULL`,
      [userId]
    );
    return rows.length > 0;
  }

  function mapRating(row) {
    const words = row.word_count ?? null;
    return {
      id: row.id,
      anonymousId: row.anonymous_id,
      condition: row.condition || "readease",
      font: row.font,
      theme: row.theme,
      comfortScore: row.comfort_score,
      readingSeconds: row.reading_seconds,
      wordCount: words,
      wpm: words ? Math.round((words * 60) / row.reading_seconds) : null,
      comprehensionCorrect: row.comprehension_correct ?? null,
      createdAt: new Date(row.created_at).toISOString(),
    };
  }

  async function addRating({
    font,
    theme,
    comfortScore,
    readingSeconds,
    condition = "readease",
    wordCount = null,
    comprehensionCorrect = null,
  }) {
    const anonymousId = crypto.randomUUID();
    const { rows } = await pool.query(
      `INSERT INTO study_ratings (anonymous_id, font, theme, comfort_score, reading_seconds, condition, word_count, comprehension_correct)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, anonymous_id, condition, font, theme, comfort_score, reading_seconds, word_count, comprehension_correct, created_at`,
      [
        anonymousId,
        font,
        theme,
        comfortScore,
        readingSeconds,
        condition,
        wordCount,
        comprehensionCorrect,
      ]
    );
    return mapRating(rows[0]);
  }

  async function listRatings() {
    const { rows } = await pool.query(
      `SELECT id, anonymous_id, condition, font, theme, comfort_score, reading_seconds, word_count, comprehension_correct, created_at
       FROM study_ratings
       ORDER BY created_at DESC
       LIMIT 5000`
    );
    return rows.map(mapRating);
  }

  return { setConsent, hasConsent, addRating, listRatings };
}
