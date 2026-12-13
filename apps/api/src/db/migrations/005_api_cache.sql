CREATE TABLE IF NOT EXISTS api_cache (
  key text PRIMARY KEY,
  api_name text NOT NULL,
  payload jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS api_cache_expires_at_idx ON api_cache (expires_at);
