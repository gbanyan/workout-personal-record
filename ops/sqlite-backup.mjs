import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const [sourcePath, destinationPath] = process.argv.slice(2);

if (!sourcePath || !destinationPath) {
  console.error("Usage: node sqlite-backup.mjs /path/to/workout.db /path/to/backup.db");
  process.exit(2);
}

if (path.resolve(sourcePath) === path.resolve(destinationPath)) {
  throw new Error("Source and destination must be different files");
}

if (fs.existsSync(destinationPath)) {
  throw new Error(`Refusing to overwrite existing backup: ${destinationPath}`);
}

fs.mkdirSync(path.dirname(destinationPath), { recursive: true });

let database;
try {
  database = new Database(sourcePath, {
    readonly: true,
    fileMustExist: true,
  });
  database.pragma("busy_timeout = 5000");

  // better-sqlite3 uses SQLite's Online Backup API. This is safe while the
  // source is in WAL mode and avoids copying only the main file mid-write.
  await database.backup(destinationPath);
  fs.chmodSync(destinationPath, 0o600);

  const backup = new Database(destinationPath, {
    readonly: true,
    fileMustExist: true,
  });
  const integrity = backup.pragma("integrity_check", { simple: true });
  backup.close();
  if (integrity !== "ok") {
    throw new Error(`Backup integrity_check returned: ${integrity}`);
  }

  console.log(`Created and verified SQLite backup: ${destinationPath}`);
} catch (error) {
  fs.rmSync(destinationPath, { force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  database?.close();
}
