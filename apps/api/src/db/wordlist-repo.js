// Database queries for user saved words scoped to user_id.
export function createWordlistRepo(pool) {
  function mapRow(row) {
    return {
      id: row.id,
      word: row.word,
      definition: row.definition,
      createdAt: new Date(row.created_at).toISOString(),
    };
  }

  async function listByUser(userId) {
    const { rows } = await pool.query(
      `SELECT id, word, definition, created_at
       FROM saved_words
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows.map(mapRow);
  }

  async function save(userId, word, definition) {
    const { rows } = await pool.query(
      `INSERT INTO saved_words (user_id, word, definition)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, word) DO UPDATE SET definition = EXCLUDED.definition
       RETURNING id, word, definition, created_at`,
      [userId, word.toLowerCase(), definition]
    );
    return mapRow(rows[0]);
  }

  async function remove(userId, wordId) {
    const { rowCount } = await pool.query(
      `DELETE FROM saved_words WHERE id = $1 AND user_id = $2`,
      [wordId, userId]
    );
    return rowCount > 0;
  }

  return { listByUser, save, remove };
}
