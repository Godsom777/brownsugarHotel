import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { sql } from "drizzle-orm";
import type { ManagedDatabase } from "./client";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle");

/**
 * Applies all unapplied `.sql` migrations from `drizzle/` in lexical order
 * and records each applied filename in `_schema_migrations`.
 * Safe to invoke repeatedly (idempotent).
 */
export async function runMigrations(managed: ManagedDatabase): Promise<string[]> {
  await managed.execSql(`
    CREATE TABLE IF NOT EXISTS "_schema_migrations" (
      "filename" varchar(255) PRIMARY KEY NOT NULL,
      "applied_at" timestamp with time zone DEFAULT now() NOT NULL
    );
  `);

  const appliedResult = await managed.db.execute<{ filename: string }>(
    sql`SELECT "filename" FROM "_schema_migrations" ORDER BY "filename" ASC`,
  );

  const appliedRows: Array<{ filename: string }> = Array.isArray(appliedResult)
    ? appliedResult
    : ((appliedResult as { rows?: Array<{ filename: string }> }).rows ?? []);

  const appliedSet = new Set(appliedRows.map((r) => r.filename));

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  const newlyApplied: string[] = [];

  for (const filename of files) {
    if (appliedSet.has(filename)) {
      continue;
    }

    const migrationSql = readFileSync(join(MIGRATIONS_DIR, filename), "utf8");
    await managed.execSql(migrationSql);
    await managed.db.execute(
      sql`INSERT INTO "_schema_migrations" ("filename") VALUES (${filename})`,
    );
    newlyApplied.push(filename);
  }

  return newlyApplied;
}
