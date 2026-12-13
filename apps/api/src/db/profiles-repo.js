// Database queries for cloud reading profiles scoped to user_id.
export function createProfilesRepo(pool) {
  function mapRow(row) {
    return {
      id: row.id,
      name: row.name,
      settings: row.settings,
      isActive: row.is_active,
      updatedAt: new Date(row.updated_at).toISOString(),
    };
  }

  async function listByUser(userId) {
    const { rows } = await pool.query(
      `SELECT id, name, settings, is_active, updated_at
       FROM profiles
       WHERE user_id = $1
       ORDER BY name ASC`,
      [userId]
    );
    return rows.map(mapRow);
  }

  async function findById(userId, profileId) {
    const { rows } = await pool.query(
      `SELECT id, name, settings, is_active, updated_at
       FROM profiles
       WHERE id = $1 AND user_id = $2`,
      [profileId, userId]
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  async function create(userId, data) {
    if (data.isActive) {
      await pool.query(`UPDATE profiles SET is_active = false WHERE user_id = $1`, [userId]);
    }
    const updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
    const { rows } = await pool.query(
      `INSERT INTO profiles (user_id, name, settings, is_active, updated_at)
       VALUES ($1, $2, $3::jsonb, $4, $5)
       RETURNING id, name, settings, is_active, updated_at`,
      [userId, data.name, JSON.stringify(data.settings), data.isActive, updatedAt]
    );
    return mapRow(rows[0]);
  }

  async function update(userId, profileId, data) {
    if (data.isActive) {
      await pool.query(`UPDATE profiles SET is_active = false WHERE user_id = $1`, [userId]);
    }
    const updatedAt = data.updatedAt ? new Date(data.updatedAt) : new Date();
    const { rows } = await pool.query(
      `UPDATE profiles
       SET name = $3, settings = $4::jsonb, is_active = $5, updated_at = $6
       WHERE id = $1 AND user_id = $2
       RETURNING id, name, settings, is_active, updated_at`,
      [profileId, userId, data.name, JSON.stringify(data.settings), data.isActive, updatedAt]
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  async function remove(userId, profileId) {
    const { rowCount } = await pool.query(`DELETE FROM profiles WHERE id = $1 AND user_id = $2`, [
      profileId,
      userId,
    ]);
    return rowCount > 0;
  }

  return { listByUser, findById, create, update, remove };
}
