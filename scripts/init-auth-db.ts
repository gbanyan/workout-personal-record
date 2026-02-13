import Database from "better-sqlite3";

const sqlite = new Database("./data/workout.db");

// Better Auth required tables for SQLite
const createUserTable = `
CREATE TABLE IF NOT EXISTS user (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL DEFAULT 0,
  name TEXT,
  image TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);
`;

const createSessionTable = `
CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  expiresAt INTEGER NOT NULL,
  token TEXT NOT NULL UNIQUE,
  ipAddress TEXT,
  userAgent TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
`;

const createAccountTable = `
CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY,
  userId TEXT NOT NULL,
  accountId TEXT NOT NULL,
  providerId TEXT NOT NULL,
  accessToken TEXT,
  refreshToken TEXT,
  idToken TEXT,
  expiresAt INTEGER,
  password TEXT,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL,
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
`;

const createVerificationTable = `
CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  expiresAt INTEGER NOT NULL,
  createdAt INTEGER NOT NULL,
  updatedAt INTEGER NOT NULL
);
`;

try {
  sqlite.exec(createUserTable);
  sqlite.exec(createSessionTable);
  sqlite.exec(createAccountTable);
  sqlite.exec(createVerificationTable);

  console.log("Better Auth tables created successfully");

  // Verify tables exist
  const tables = sqlite.prepare(`
    SELECT name FROM sqlite_master WHERE type='table' AND name IN ('user', 'session', 'account', 'verification')
  `).all();

  console.log("Tables created:", tables.map((t: any) => t.name).join(", "));
} catch (error) {
  console.error("Error creating tables:", error);
  process.exit(1);
} finally {
  sqlite.close();
}
