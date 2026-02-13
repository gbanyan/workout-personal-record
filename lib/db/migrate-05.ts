import Database from "better-sqlite3";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbPath = join(__dirname, "../../data/workout.db");
const db = new Database(dbPath);

console.log("Starting migration 05: Composite unique constraint for custom exercises...");

try {
  // Drop old unique index on canonical_name
  db.exec(`DROP INDEX IF EXISTS exercises_canonical_name_unique`);
  console.log("✓ Dropped old unique index on canonical_name");

  // Create new composite unique index on (user_id, canonical_name)
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS exercises_user_canonical_unique
    ON exercises(user_id, canonical_name)
  `);
  console.log("✓ Created composite unique index on (user_id, canonical_name)");

  console.log("Migration 05 completed successfully!");
} catch (error) {
  console.error("Migration failed:", error);
  process.exit(1);
} finally {
  db.close();
}
