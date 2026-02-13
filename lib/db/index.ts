import "server-only";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

// Create SQLite database connection
export const sqlite = new Database("./data/workout.db");

// Configure pragmas for concurrency and data integrity
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 5000");

// Create Drizzle instance with schema
export const db = drizzle(sqlite, { schema });
