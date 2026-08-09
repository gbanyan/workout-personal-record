import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { migrateDatabase } from "./migrations";

// Kept as a compatibility command for existing operators. New schema work is
// versioned under migrations/ and is safe to replay on an already-upgraded DB.
const dataDirectory = path.join(process.cwd(), "data");
fs.mkdirSync(dataDirectory, { recursive: true });
const db = new Database(path.join(dataDirectory, "workout.db"));

try {
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrateDatabase(db);
  console.log("Versioned migrations completed successfully.");
} finally {
  db.close();
}
