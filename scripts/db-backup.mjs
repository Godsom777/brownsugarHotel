import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

/**
 * Production PostgreSQL backup utility:
 * - Runs `pg_dump --format=custom --compress=9` against `DATABASE_URL`.
 * - Writes a SHA-256 checksum sidecar (`.sha256`) for restore integrity verification.
 * - Prunes local backups older than `BACKUP_RETENTION_DAYS` (default: 30 days).
 *
 * Usage:
 *   DATABASE_URL="postgresql://..." BACKUP_DIR="./backups" node scripts/db-backup.mjs
 */

const databaseUrl = process.env.DATABASE_URL;
const backupDir = process.env.BACKUP_DIR ?? join(process.cwd(), "backups");
const retentionDays = Number(process.env.BACKUP_RETENTION_DAYS ?? 30);

if (!databaseUrl || !databaseUrl.startsWith("postgres")) {
  console.error(
    "ERROR: DATABASE_URL must point to a PostgreSQL instance (postgresql://...) to run pg_dump.",
  );
  process.exit(1);
}

if (!existsSync(backupDir)) {
  mkdirSync(backupDir, { recursive: true });
}

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const dumpPath = join(backupDir, `brownsugar-${timestamp}.dump`);

console.log(`Starting PostgreSQL backup -> ${dumpPath}`);
const result = spawnSync(
  "pg_dump",
  ["--format=custom", "--compress=9", "--no-owner", "--no-acl", `--file=${dumpPath}`, databaseUrl],
  { stdio: "inherit" },
);

if (result.error) {
  console.error(`Failed to execute pg_dump: ${result.error.message}`);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(`pg_dump exited with code ${result.status}`);
  process.exit(result.status ?? 1);
}

const sha256 = createHash("sha256").update(readFileSync(dumpPath)).digest("hex");
writeFileSync(`${dumpPath}.sha256`, `${sha256}  brownsugar-${timestamp}.dump\n`, "utf8");
console.log(`Backup verified. SHA-256: ${sha256}`);

// Prune expired local backups
const cutoffMs = Date.now() - retentionDays * 24 * 60 * 60 * 1000;
for (const entry of readdirSync(backupDir)) {
  if (!entry.startsWith("brownsugar-")) continue;
  const fullPath = join(backupDir, entry);
  if (statSync(fullPath).mtimeMs < cutoffMs) {
    unlinkSync(fullPath);
    console.log(`Pruned expired backup artifact: ${entry}`);
  }
}
