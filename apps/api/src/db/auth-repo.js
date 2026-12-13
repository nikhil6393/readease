// Database queries for users and refresh tokens.
export function createAuthRepo(pool) {
  async function createUser(email, passwordHash) {
    const { rows } = await pool.query(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, created_at`,
      [email, passwordHash]
    );
    return rows[0];
  }

  async function findUserByEmail(email) {
    const { rows } = await pool.query(
      `SELECT id, email, password_hash
       FROM users
       WHERE email = $1 AND deleted_at IS NULL`,
      [email]
    );
    return rows[0] || null;
  }

  async function insertRefreshToken(userId, tokenHash, expiresAt) {
    await pool.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt]
    );
  }

  async function findRefreshToken(tokenHash) {
    const { rows } = await pool.query(
      `SELECT id, user_id, expires_at, revoked_at
       FROM refresh_tokens
       WHERE token_hash = $1`,
      [tokenHash]
    );
    return rows[0] || null;
  }

  async function revokeTokenById(id) {
    const { rowCount } = await pool.query(
      `UPDATE refresh_tokens
       SET revoked_at = now()
       WHERE id = $1 AND revoked_at IS NULL`,
      [id]
    );
    return rowCount > 0;
  }

  async function revokeTokenByHash(userId, tokenHash) {
    await pool.query(
      `UPDATE refresh_tokens
       SET revoked_at = now()
       WHERE user_id = $1 AND token_hash = $2 AND revoked_at IS NULL`,
      [userId, tokenHash]
    );
  }

  async function revokeAllForUser(userId) {
    await pool.query(
      `UPDATE refresh_tokens
       SET revoked_at = now()
       WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId]
    );
  }

  return {
    createUser,
    findUserByEmail,
    insertRefreshToken,
    findRefreshToken,
    revokeTokenById,
    revokeTokenByHash,
    revokeAllForUser,
  };
}
