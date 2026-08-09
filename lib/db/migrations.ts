import fs from "node:fs";
import path from "node:path";
import type Database from "better-sqlite3";

type SqliteDatabase = Database.Database;

export type DuplicateWorkoutExercise = {
  workoutId: string;
  exerciseId: string;
  blockCount: number;
};

export function duplicateWorkoutExerciseMessage(
  duplicates: readonly DuplicateWorkoutExercise[]
): string {
  const details = duplicates
    .map(
      ({ workoutId, exerciseId, blockCount }) =>
        `${workoutId}/${exerciseId} (${blockCount} blocks)`
    )
    .join(", ");
  return (
    "Migration 0003 cannot enforce one exercise block per workout because " +
    `duplicate blocks exist: ${details}. No rows were changed. Back up the ` +
    "database, merge each duplicate by moving its sets to one block with " +
    "unique set numbers, then rerun the migration."
  );
}

const migrationTableSql = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`;

function migrationFiles(migrationsDir: string): string[] {
  return fs
    .readdirSync(migrationsDir)
    .filter((file) => /^\d+_.+\.sql$/.test(file))
    .sort();
}

function tableColumns(sqlite: SqliteDatabase, table: string): Set<string> {
  return new Set(
    (sqlite.pragma(`table_info(${table})`) as Array<{ name: string }>).map(
      (column) => column.name
    )
  );
}

/**
 * Early integrated builds used drizzle-kit push to create the normalized
 * schema without a migration ledger. Recognize that exact shape so upgrades
 * do not try to rebuild an already-normalized database as if it were legacy.
 */
function adoptUntrackedNormalizedSchema(sqlite: SqliteDatabase): void {
  const appliedCount = sqlite
    .prepare("SELECT COUNT(*) AS count FROM schema_migrations")
    .get() as { count: number };
  if (appliedCount.count !== 0) {
    return;
  }

  const setColumns = tableColumns(sqlite, "sets");
  const workoutExerciseColumns = tableColumns(sqlite, "workout_exercises");
  const exerciseColumns = tableColumns(sqlite, "exercises");
  const workoutColumns = tableColumns(sqlite, "workouts");
  const isNormalized =
    setColumns.has("workout_exercise_id") &&
    !setColumns.has("workout_id") &&
    workoutExerciseColumns.has("exercise_id") &&
    exerciseColumns.has("updated_at") &&
    workoutColumns.has("started_at");

  if (!isNormalized) {
    return;
  }

  const record = sqlite.prepare(
    "INSERT OR IGNORE INTO schema_migrations (id) VALUES (?)"
  );
  sqlite.transaction(() => {
    record.run("0001_initial.sql");
    record.run("0002_normalize_workout_domain.sql");
  })();
}

function assertWorkoutExerciseIdentityCanBeEnforced(sqlite: SqliteDatabase): void {
  const duplicates = sqlite
    .prepare(
      `SELECT workout_id AS workoutId, exercise_id AS exerciseId,
              COUNT(*) AS blockCount
       FROM workout_exercises
       GROUP BY workout_id, exercise_id
       HAVING COUNT(*) > 1
       ORDER BY workout_id, exercise_id
       LIMIT 10`
    )
    .all() as DuplicateWorkoutExercise[];

  if (duplicates.length > 0) {
    throw new Error(duplicateWorkoutExerciseMessage(duplicates));
  }
}

/**
 * Apply numbered SQL migrations exactly once. The runner is deliberately
 * independent of Drizzle so it can bootstrap an empty SQLite volume before
 * Better Auth or the application starts querying it.
 */
export function migrateDatabase(
  sqlite: SqliteDatabase,
  migrationsDir = path.join(process.cwd(), "migrations")
): void {
  sqlite.exec(migrationTableSql);
  adoptUntrackedNormalizedSchema(sqlite);

  const applied = new Set(
    (sqlite.prepare("SELECT id FROM schema_migrations ORDER BY id").all() as Array<{ id: string }>).map(
      (row) => row.id
    )
  );

  for (const file of migrationFiles(migrationsDir)) {
    if (applied.has(file)) {
      continue;
    }

    const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const needsLegacyRebuild = file === "0002_normalize_workout_domain.sql";

    if (file === "0003_enforce_workout_exercise_identity.sql") {
      assertWorkoutExerciseIdentityCanBeEnforced(sqlite);
    }

    if (needsLegacyRebuild) {
      sqlite.pragma("foreign_keys = OFF");
    }

    try {
      sqlite.exec("BEGIN");
      sqlite.exec(sql);
      sqlite
        .prepare("INSERT INTO schema_migrations (id) VALUES (?)")
        .run(file);
      sqlite.exec("COMMIT");
    } catch (error) {
      try {
        sqlite.exec("ROLLBACK");
      } catch {
        // Preserve the original migration error.
      }
      throw new Error(`Migration ${file} failed`, { cause: error });
    } finally {
      if (needsLegacyRebuild) {
        sqlite.pragma("foreign_keys = ON");
      }
    }
  }

  // Fail early if a migration left invalid references behind.
  const foreignKeyErrors = sqlite.pragma("foreign_key_check") as Array<unknown>;
  if (foreignKeyErrors.length > 0) {
    throw new Error(`SQLite foreign key check failed for ${foreignKeyErrors.length} row(s)`);
  }
}
