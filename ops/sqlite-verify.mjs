import Database from "better-sqlite3";

const databasePath = process.argv[2];

if (!databasePath) {
  console.error("Usage: node sqlite-verify.mjs /path/to/workout.db");
  process.exit(2);
}

let database;

try {
  database = new Database(databasePath, {
    readonly: true,
    fileMustExist: true,
  });
  database.pragma("busy_timeout = 5000");

  const integrity = database.pragma("integrity_check", { simple: true });
  if (integrity !== "ok") {
    throw new Error(`SQLite integrity_check returned: ${integrity}`);
  }

  const foreignKeyErrors = database.pragma("foreign_key_check");
  if (foreignKeyErrors.length > 0) {
    throw new Error(`SQLite foreign_key_check found ${foreignKeyErrors.length} issue(s)`);
  }

  console.log(`Verified ${databasePath}: integrity_check=ok foreign_key_check=ok`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  database?.close();
}
