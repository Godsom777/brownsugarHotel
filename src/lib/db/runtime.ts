import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ensureBootstrapAdmin } from "@/lib/auth/bootstrap";
import {
  type AppDatabase,
  createDatabaseFromUrl,
  createInMemoryDatabase,
  type ManagedDatabase,
} from "./client";
import { importMenuCsv } from "./menu-importer";
import { runMigrations } from "./migrate";
import { seedPlaceholderRooms } from "./seed-rooms";

const globalForDb = globalThis as unknown as {
  __brownsugarFallbackDb?: Promise<ManagedDatabase>;
};

async function getSeededFallbackDb(): Promise<ManagedDatabase> {
  if (!globalForDb.__brownsugarFallbackDb) {
    globalForDb.__brownsugarFallbackDb = (async () => {
      const managed = await createInMemoryDatabase();
      await runMigrations(managed);
      const seedCsv = readFileSync(join(process.cwd(), "data", "menu-seed.csv"), "utf8");
      await importMenuCsv(managed.db, seedCsv, {
        actorEmail: "system-seed@brownsugarhotel.com",
      });
      await seedPlaceholderRooms(managed.db);
      await ensureBootstrapAdmin(managed.db);
      return managed;
    })();
  }
  return globalForDb.__brownsugarFallbackDb;
}

export interface DatabaseOperationResult<T> {
  result: T;
  dataSource: "postgres" | "pglite-fallback";
}

/**
 * Executes a database operation against the configured PostgreSQL `DATABASE_URL` when reachable,
 * or transparently against the shared migrated & seeded embedded PGlite instance in local/CI environments.
 */
export async function withAppDatabase<T>(
  operation: (db: AppDatabase) => Promise<T>,
): Promise<DatabaseOperationResult<T>> {
  const databaseUrl = process.env.DATABASE_URL;
  const shouldTryExternalPostgres =
    process.env.NODE_ENV !== "test" &&
    Boolean(databaseUrl) &&
    !databaseUrl!.startsWith("memory://") &&
    !databaseUrl!.startsWith("pglite://");

  if (shouldTryExternalPostgres && databaseUrl) {
    let managed: ManagedDatabase | null = null;
    try {
      managed = await createDatabaseFromUrl(databaseUrl);
      const result = await operation(managed.db);
      return { result, dataSource: "postgres" };
    } catch {
      // Fall through cleanly to shared embedded PGlite when local Postgres daemon is offline
    } finally {
      if (managed) {
        await managed.close().catch(() => {});
      }
    }
  }

  const fallback = await getSeededFallbackDb();
  const result = await operation(fallback.db);
  return { result, dataSource: "pglite-fallback" };
}
