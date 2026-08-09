-- Upgrade the prototype to session -> ordered exercise -> set.
-- The migration runner temporarily disables FK enforcement while rebuilding
-- SQLite tables. Every copied row is then attached to a new FK-constrained
-- table before enforcement is restored.

-- Preserve legacy rows whose owner account was not present in the old auth
-- table. They remain inaccessible until that account is repaired, but are not
-- silently discarded during migration.
INSERT OR IGNORE INTO user (id, email, emailVerified, name, image, createdAt, updatedAt)
SELECT DISTINCT source_user_id,
  'legacy-' || lower(hex(source_user_id)) || '@invalid.local',
  0,
  'Legacy migrated account',
  NULL,
  CAST(strftime('%s', 'now') AS INTEGER) * 1000,
  CAST(strftime('%s', 'now') AS INTEGER) * 1000
FROM (
  SELECT user_id AS source_user_id FROM workouts WHERE user_id IS NOT NULL
  UNION
  SELECT user_id AS source_user_id FROM exercises WHERE user_id IS NOT NULL
) AS legacy_owners
WHERE NOT EXISTS (SELECT 1 FROM user WHERE user.id = legacy_owners.source_user_id);

-- Rebuild exercises and aliases to add owner FK, metadata-compatible fields,
-- and deterministic alias uniqueness/primary-alias constraints.
ALTER TABLE exercise_aliases RENAME TO exercise_aliases_legacy;
ALTER TABLE exercises RENAME TO exercises_legacy;

CREATE TABLE exercises (
  id TEXT PRIMARY KEY,
  canonical_name TEXT NOT NULL,
  muscle_group TEXT NOT NULL,
  equipment TEXT,
  is_custom INTEGER NOT NULL DEFAULT 0,
  user_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, canonical_name),
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE,
  CHECK ((is_custom = 0 AND user_id IS NULL) OR (is_custom = 1 AND user_id IS NOT NULL))
);

INSERT INTO exercises (
  id, canonical_name, muscle_group, equipment, is_custom, user_id, created_at, updated_at
)
SELECT
  id,
  canonical_name,
  muscle_group,
  equipment,
  CASE WHEN is_custom = 1 THEN 1 ELSE 0 END,
  CASE WHEN is_custom = 1 THEN user_id ELSE NULL END,
  COALESCE(created_at, CURRENT_TIMESTAMP),
  COALESCE(created_at, CURRENT_TIMESTAMP)
FROM exercises_legacy;

CREATE TABLE exercise_aliases (
  id TEXT PRIMARY KEY,
  exercise_id TEXT NOT NULL,
  alias TEXT NOT NULL,
  language TEXT NOT NULL,
  is_primary INTEGER NOT NULL DEFAULT 0,
  UNIQUE (exercise_id, language, alias),
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

INSERT OR IGNORE INTO exercise_aliases (id, exercise_id, alias, language, is_primary)
SELECT id, exercise_id, alias, language, COALESCE(is_primary, 0)
FROM exercise_aliases_legacy;

CREATE INDEX exercises_user_id_idx ON exercises(user_id);
CREATE INDEX exercise_aliases_exercise_id_idx ON exercise_aliases(exercise_id);
CREATE INDEX exercise_primary_alias_idx ON exercise_aliases(exercise_id, language, is_primary);
CREATE UNIQUE INDEX exercise_primary_alias_unique
  ON exercise_aliases(exercise_id, language)
  WHERE is_primary = 1;
DROP TABLE exercise_aliases_legacy;
DROP TABLE exercises_legacy;

CREATE TABLE exercise_metadata (
  exercise_id TEXT PRIMARY KEY,
  instructions TEXT,
  cues TEXT,
  precautions TEXT,
  alternatives TEXT,
  difficulty TEXT,
  movement_pattern TEXT,
  primary_muscles TEXT,
  secondary_muscles TEXT,
  source_url TEXT NOT NULL,
  source_revision TEXT NOT NULL,
  license TEXT NOT NULL,
  attribution TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);
CREATE INDEX exercise_metadata_source_revision_idx ON exercise_metadata(source_revision);

-- Rebuild workouts to make the owner relationship explicit and add session
-- timing/body-weight fields while preserving the legacy date column.
ALTER TABLE workouts RENAME TO workouts_legacy;
CREATE TABLE workouts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  date TEXT NOT NULL,
  started_at TEXT,
  completed_at TEXT,
  timezone TEXT,
  body_weight TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES user(id) ON DELETE CASCADE
);

INSERT INTO workouts (id, user_id, date, started_at, notes, created_at)
SELECT id, user_id, date, date || 'T00:00:00.000Z', notes, COALESCE(created_at, CURRENT_TIMESTAMP)
FROM workouts_legacy;
DROP TABLE workouts_legacy;
CREATE INDEX workouts_user_date_idx ON workouts(user_id, date);

-- Keep the old set rows available while their two foreign keys are replaced
-- by the ordered workout_exercises relation.
ALTER TABLE sets RENAME TO sets_legacy;

CREATE TABLE workout_exercises (
  id TEXT PRIMARY KEY,
  workout_id TEXT NOT NULL,
  exercise_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  superset_key TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workout_id, position),
  UNIQUE (workout_id, exercise_id, position),
  FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id)
);

INSERT INTO workout_exercises (id, workout_id, exercise_id, position)
SELECT
  'we_' || workout_id || '_' || exercise_id,
  workout_id,
  exercise_id,
  ROW_NUMBER() OVER (
    PARTITION BY workout_id
    ORDER BY MIN(set_number), exercise_id
  )
FROM sets_legacy
GROUP BY workout_id, exercise_id;

CREATE INDEX workout_exercises_workout_id_idx ON workout_exercises(workout_id);
CREATE INDEX workout_exercises_exercise_id_idx ON workout_exercises(exercise_id);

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
  side TEXT,
  tempo TEXT,
  notes TEXT,
  completed INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workout_exercise_id, set_number),
  FOREIGN KEY (workout_exercise_id) REFERENCES workout_exercises(id) ON DELETE CASCADE,
  CHECK (set_number >= 1),
  CHECK (load <> '' AND load NOT GLOB '*[^0-9.]*' AND load NOT LIKE '%.%.%' AND CAST(load AS REAL) >= 0),
  CHECK (set_type IN ('warmup', 'working', 'drop', 'failure', 'amrap', 'cooldown', 'other')),
  CHECK (load_unit IN ('kg', 'lb', 'bodyweight', 'none')),
  CHECK (reps IS NULL OR (reps >= 0 AND reps <= 1000)),
  CHECK (rpe IS NULL OR (rpe >= 0 AND rpe <= 10)),
  CHECK (rir IS NULL OR (rir >= 0 AND rir <= 20)),
  CHECK (rest_seconds IS NULL OR (rest_seconds >= 0 AND rest_seconds <= 86400)),
  CHECK (duration_seconds IS NULL OR (duration_seconds >= 0 AND duration_seconds <= 86400)),
  CHECK (side IS NULL OR side IN ('left', 'right', 'bilateral')),
  CHECK (distance IS NULL OR (distance <> '' AND distance NOT GLOB '*[^0-9.]*' AND distance NOT LIKE '%.%.%' AND CAST(distance AS REAL) >= 0)),
  CHECK (completed IN (0, 1))
);

INSERT INTO sets (
  id, workout_exercise_id, set_number, set_type, load, load_unit, reps,
  rpe, rest_seconds, notes, completed, created_at
)
SELECT
  id,
  'we_' || workout_id || '_' || exercise_id,
  ROW_NUMBER() OVER (
    PARTITION BY workout_id, exercise_id
    ORDER BY set_number, id
  ),
  'working',
  CAST(weight AS TEXT),
  'kg',
  reps,
  perceived_effort,
  rest_seconds,
  notes,
  1,
  COALESCE(created_at, CURRENT_TIMESTAMP)
FROM sets_legacy;

CREATE INDEX sets_workout_exercise_id_idx ON sets(workout_exercise_id);
DROP TABLE sets_legacy;
