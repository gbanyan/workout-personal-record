-- Add activity classification and per-set cardio metrics.
-- Existing exercise rows become strength activities through the column default.
ALTER TABLE exercises
  ADD COLUMN exercise_type TEXT NOT NULL DEFAULT 'strength'
  CHECK (exercise_type IN ('strength', 'cardio', 'hiit'));

-- SQLite cannot alter an existing table CHECK constraint in place. Rebuild the
-- normalized sets table while copying every legacy value unchanged.
DROP INDEX IF EXISTS sets_workout_exercise_id_idx;
ALTER TABLE sets RENAME TO sets_legacy_0004;

CREATE TABLE sets (
  id TEXT PRIMARY KEY,
  workout_exercise_id TEXT NOT NULL,
  set_number INTEGER NOT NULL,
  set_type TEXT NOT NULL DEFAULT 'working',
  load TEXT NOT NULL,
  load_unit TEXT NOT NULL DEFAULT 'kg',
  reps INTEGER,
  rpe REAL,
  rir INTEGER,
  rest_seconds INTEGER,
  duration_seconds INTEGER,
  distance TEXT,
  distance_unit TEXT NOT NULL DEFAULT 'km',
  heart_rate_avg INTEGER,
  heart_rate_max INTEGER,
  calories INTEGER,
  side TEXT,
  tempo TEXT,
  notes TEXT,
  completed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workout_exercise_id, set_number),
  FOREIGN KEY (workout_exercise_id) REFERENCES workout_exercises(id) ON DELETE CASCADE,
  CHECK (set_number >= 1),
  CHECK (load <> '' AND load NOT GLOB '*[^0-9.]*' AND load NOT LIKE '%.%.%' AND CAST(load AS REAL) >= 0),
  CHECK (set_type IN ('warmup', 'working', 'drop', 'failure', 'amrap', 'cooldown', 'other', 'interval', 'recovery')),
  CHECK (load_unit IN ('kg', 'lb', 'bodyweight', 'none')),
  CHECK (reps IS NULL OR (reps >= 0 AND reps <= 1000)),
  CHECK (rpe IS NULL OR (rpe >= 0 AND rpe <= 10)),
  CHECK (rir IS NULL OR (rir >= 0 AND rir <= 20)),
  CHECK (rest_seconds IS NULL OR (rest_seconds >= 0 AND rest_seconds <= 86400)),
  CHECK (duration_seconds IS NULL OR (duration_seconds >= 0 AND duration_seconds <= 86400)),
  CHECK (distance IS NULL OR (distance <> '' AND distance NOT GLOB '*[^0-9.]*' AND distance NOT LIKE '%.%.%' AND CAST(distance AS REAL) >= 0)),
  CHECK (distance_unit IN ('km', 'mi', 'm', 'yd')),
  CHECK ((heart_rate_avg IS NULL OR (heart_rate_avg >= 30 AND heart_rate_avg <= 250)) AND
         (heart_rate_max IS NULL OR (heart_rate_max >= 30 AND heart_rate_max <= 250)) AND
         (heart_rate_avg IS NULL OR heart_rate_max IS NULL OR heart_rate_max >= heart_rate_avg)),
  CHECK (calories IS NULL OR calories >= 0),
  CHECK (side IS NULL OR side IN ('left', 'right', 'bilateral')),
  CHECK (completed IN (0, 1))
);

INSERT INTO sets (
  id, workout_exercise_id, set_number, set_type, load, load_unit, reps,
  rpe, rir, rest_seconds, duration_seconds, distance, distance_unit,
  heart_rate_avg, heart_rate_max, calories, side, tempo, notes, completed,
  created_at
)
SELECT
  id, workout_exercise_id, set_number, set_type, load, load_unit, reps,
  rpe, rir, rest_seconds, duration_seconds, distance, 'km',
  NULL, NULL, NULL, side, tempo, notes, completed, created_at
FROM sets_legacy_0004;

DROP TABLE sets_legacy_0004;
CREATE INDEX sets_workout_exercise_id_idx ON sets(workout_exercise_id);
