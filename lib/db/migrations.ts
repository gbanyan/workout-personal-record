import fs from "node:fs";
import path from "node:path";
import type Database from "better-sqlite3";

type SqliteDatabase = Database.Database;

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
