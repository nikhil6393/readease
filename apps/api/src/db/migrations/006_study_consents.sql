CREATE TABLE IF NOT EXISTS study_consents (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  consented_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz
);
