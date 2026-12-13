CREATE TABLE IF NOT EXISTS study_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anonymous_id uuid NOT NULL,
  font text NOT NULL,
  theme text NOT NULL,
  comfort_score integer NOT NULL CHECK (comfort_score BETWEEN 1 AND 5),
  reading_seconds integer NOT NULL CHECK (reading_seconds BETWEEN 1 AND 3600),
  created_at timestamptz NOT NULL DEFAULT now()
);
