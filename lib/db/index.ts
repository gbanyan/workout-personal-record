import "server-only";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import { migrateDatabase } from "./migrations";

// Create SQLite database connection
const dataDirectory = path.join(process.cwd(), "data");
fs.mkdirSync(dataDirectory, { recursive: true });
export const sqlite = new Database(path.join(dataDirectory, "workout.db"));

// Configure pragmas for concurrency and data integrity
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 5000");

// Migrate before exposing the connection to Better Auth or application code.
migrateDatabase(sqlite);

// Create Drizzle instance with schema
export const db = drizzle(sqlite, { schema });
