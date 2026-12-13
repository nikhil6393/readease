// Shared PostgreSQL cache with single-flight deduplication for concurrent requests.
export function createCache(pool) {
  const pending = new Map();

  async function getOrFetch(key, apiName, ttlSeconds, fetcher) {
    const cached = await pool.query(
      "SELECT payload FROM api_cache WHERE key = $1 AND expires_at > now()",
      [key]
    );
    if (cached.rows.length > 0) return cached.rows[0].payload;

    if (pending.has(key)) return pending.get(key);

    const work = (async () => {
      const value = await fetcher();
      if (value !== null && value !== undefined) {
        await pool.query(
          `INSERT INTO api_cache (key, api_name, payload, fetched_at, expires_at)
           VALUES ($1, $2, $3::jsonb, now(), now() + make_interval(secs => $4))
           ON CONFLICT (key) DO UPDATE
           SET payload = EXCLUDED.payload, fetched_at = now(), expires_at = EXCLUDED.expires_at`,
          [key, apiName, JSON.stringify(value), ttlSeconds]
        );
      }
      return value;
    })().finally(() => {
      pending.delete(key);
    });

    pending.set(key, work);
    return work;
  }

  async function cleanupExpired() {
    const result = await pool.query("DELETE FROM api_cache WHERE expires_at <= now()");
    return result.rowCount || 0;
  }

  return { getOrFetch, cleanupExpired };
}
