ALTER TABLE study_ratings
  ADD COLUMN IF NOT EXISTS condition text NOT NULL DEFAULT 'readease'
    CHECK (condition IN ('baseline', 'readease')),
  ADD COLUMN IF NOT EXISTS word_count integer CHECK (word_count BETWEEN 1 AND 5000),
  ADD COLUMN IF NOT EXISTS comprehension_correct boolean;
