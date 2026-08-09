import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { migrateDatabase } from "../lib/db/migrations";

// Backwards-compatible entry point: auth tables are now part of the complete
// versioned bootstrap instead of being created by a separate ad-hoc script.
const dataDirectory = path.join(process.cwd(), "data");
fs.mkdirSync(dataDirectory, { recursive: true });
const sqlite = new Database(path.join(dataDirectory, "workout.db"));

try {
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");
  migrateDatabase(sqlite);
  console.log("Database/auth tables are ready.");
} finally {
  sqlite.close();
}
