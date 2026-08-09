-- The mobile logger presents one exercise block per workout and appends sets
-- to it. Position remains separately unique for ordering.
-- This named guard makes direct SQL execution fail clearly and transactionally
-- when an older normalized database already contains duplicates. It never
-- deletes or rewrites user data.
CREATE TEMP TABLE migration_0003_identity_guard (
  ok INTEGER CONSTRAINT migration_0003_duplicate_blocks_merge_required_no_rows_changed
    CHECK (ok = 1)
);
INSERT INTO migration_0003_identity_guard (ok)
SELECT 0
FROM workout_exercises
GROUP BY workout_id, exercise_id
HAVING COUNT(*) > 1
LIMIT 1;
DROP TABLE migration_0003_identity_guard;

CREATE UNIQUE INDEX IF NOT EXISTS workout_exercises_workout_exercise_identity
  ON workout_exercises(workout_id, exercise_id);
