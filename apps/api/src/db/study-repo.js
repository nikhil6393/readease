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

  async function addRating({ font, theme, comfortScore, readingSeconds }) {
    const anonymousId = crypto.randomUUID();
    const { rows } = await pool.query(
      `INSERT INTO study_ratings (anonymous_id, font, theme, comfort_score, reading_seconds)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, anonymous_id, font, theme, comfort_score, reading_seconds, created_at`,
      [anonymousId, font, theme, comfortScore, readingSeconds]
    );
    return {
      id: rows[0].id,
      anonymousId: rows[0].anonymous_id,
      font: rows[0].font,
      theme: rows[0].theme,
      comfortScore: rows[0].comfort_score,
      readingSeconds: rows[0].reading_seconds,
      createdAt: new Date(rows[0].created_at).toISOString(),
    };
  }

  return { setConsent, hasConsent, addRating };
}
