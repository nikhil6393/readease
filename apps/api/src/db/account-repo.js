// Database queries for account export and permanent cascade deletion.
export function createAccountRepo(pool) {
  async function findUserAuth(userId) {
    const { rows } = await pool.query(
      `SELECT id, email, password_hash, created_at
       FROM users
       WHERE id = $1 AND deleted_at IS NULL`,
      [userId]
    );
    return rows[0] || null;
  }

  async function exportUserData(userId) {
    const user = await findUserAuth(userId);
    if (!user) return null;
    const profiles = await pool.query(
      `SELECT name, settings, is_active, updated_at FROM profiles WHERE user_id = $1 ORDER BY name ASC`,
      [userId]
    );
    const words = await pool.query(
      `SELECT word, definition, created_at FROM saved_words WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return {
      exportedAt: new Date().toISOString(),
      account: {
        email: user.email,
        createdAt: new Date(user.created_at).toISOString(),
      },
      profiles: profiles.rows.map((r) => ({
        name: r.name,
        settings: r.settings,
        isActive: r.is_active,
        updatedAt: new Date(r.updated_at).toISOString(),
      })),
      savedWords: words.rows.map((r) => ({
        word: r.word,
        definition: r.definition,
        createdAt: new Date(r.created_at).toISOString(),
      })),
    };
  }

  async function deleteUser(userId) {
    const { rowCount } = await pool.query(`DELETE FROM users WHERE id = $1`, [userId]);
    return rowCount > 0;
  }

  return { findUserAuth, exportUserData, deleteUser };
}
