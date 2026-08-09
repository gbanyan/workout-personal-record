import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const replace = args.includes("--replace");
const positional = args.filter((arg) => arg !== "--replace");
const [sourcePath, destinationPath] = positional;

if (!sourcePath || !destinationPath) {
  console.error("Usage: node sqlite-restore.mjs /path/to/backup.db /app/data/workout.db [--replace]");
  process.exit(2);
}

const destinationExists = fs.existsSync(destinationPath);
const sidecars = ["-wal", "-shm"].map((suffix) => `${destinationPath}${suffix}`);
if ((destinationExists || sidecars.some((sidecar) => fs.existsSync(sidecar))) && !replace) {
  throw new Error("Destination already has data; pass --replace only after confirming the backup and downtime");
}

function verify(databasePath) {
  const database = new Database(databasePath, { readonly: true, fileMustExist: true });
  try {
    database.pragma("busy_timeout = 5000");
    const integrity = database.pragma("integrity_check", { simple: true });
    if (integrity !== "ok") {
      throw new Error(`SQLite integrity_check returned: ${integrity}`);
    }
    const foreignKeyErrors = database.pragma("foreign_key_check");
    if (foreignKeyErrors.length > 0) {
      throw new Error(`SQLite foreign_key_check found ${foreignKeyErrors.length} issue(s)`);
    }
  } finally {
    database.close();
  }
}

let source;
const tempPath = `${destinationPath}.restore-${process.pid}-${Date.now()}.tmp`;
let previousPath;

try {
  verify(sourcePath);
  source = new Database(sourcePath, { readonly: true, fileMustExist: true });
  source.pragma("busy_timeout = 5000");
  fs.mkdirSync(path.dirname(destinationPath), { recursive: true });
  await source.backup(tempPath);
  source.close();
  source = undefined;
  verify(tempPath);

  if (destinationExists) {
    const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "");
    previousPath = `${destinationPath}.before-restore-${stamp}-${process.pid}`;
    fs.renameSync(destinationPath, previousPath);
    for (const sidecar of sidecars) {
      if (fs.existsSync(sidecar)) {
        fs.renameSync(sidecar, `${previousPath}${sidecar.slice(destinationPath.length)}`);
      }
    }
  }

  fs.renameSync(tempPath, destinationPath);
  fs.chmodSync(destinationPath, 0o600);
  // The runtime image runs as UID/GID 1001. The ops container runs as root so
  // a restored database remains writable by the non-root application process.
  fs.chownSync(destinationPath, 1001, 1001);
  console.log(`Restored and verified ${sourcePath} to ${destinationPath}`);
  if (previousPath) {
    console.log(`Previous database preserved at ${previousPath}`);
  }
} catch (error) {
  source?.close();
  fs.rmSync(tempPath, { force: true });
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
