import { readFileSync } from "node:fs";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { ensureBootstrapAdmin } from "@/lib/auth/bootstrap";
import {
  type AppDatabase,
  createDatabaseFromUrl,
  createInMemoryDatabase,
  type ManagedDatabase,
} from "./client";
import { importMenuCsv } from "./menu-importer";
import { runMigrations } from "./migrate";
import { menuCategories, rooms } from "./schema";
import { seedPlaceholderRooms } from "./seed-rooms";

const globalForDb = globalThis as unknown as {
  __brownsugarFallbackDb?: Promise<ManagedDatabase>;
  __brownsugarExternalPgRetryAfter?: number;
  __brownsugarExternalPgReady?: boolean;
  __brownsugarExternalPgInit?: Promise<void>;
};

const EXTERNAL_PG_COOLDOWN_MS = 60_000;

async function initializeDatabaseSchemaAndSeed(managed: ManagedDatabase): Promise<void> {
  await runMigrations(managed);

  const [existingCategory, existingRoom] = await Promise.all([
    managed.db.select({ id: menuCategories.id }).from(menuCategories).limit(1),
    managed.db.select({ id: rooms.id }).from(rooms).where(eq(rooms.isActive, true)).limit(1),
  ]);

  if (existingCategory.length === 0) {
    const seedCsv = readFileSync(join(process.cwd(), "data", "menu-seed.csv"), "utf8");
    await importMenuCsv(managed.db, seedCsv, {
      actorEmail: "system-seed@brownsugarhotel.com",
    });
  }

  if (existingRoom.length === 0) {
    await seedPlaceholderRooms(managed.db);
  }

  await ensureBootstrapAdmin(managed.db);
}

async function getSeededFallbackDb(): Promise<ManagedDatabase> {
  if (!globalForDb.__brownsugarFallbackDb) {
    globalForDb.__brownsugarFallbackDb = (async () => {
      const managed = await createInMemoryDatabase();
      await initializeDatabaseSchemaAndSeed(managed);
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
  const now = Date.now();
  const inCooldown =
    typeof globalForDb.__brownsugarExternalPgRetryAfter === "number" &&
    now < globalForDb.__brownsugarExternalPgRetryAfter;

  const shouldTryExternalPostgres =
    process.env.NODE_ENV !== "test" &&
    !inCooldown &&
    Boolean(databaseUrl) &&
    !databaseUrl!.startsWith("memory://") &&
    !databaseUrl!.startsWith("pglite://");

  if (shouldTryExternalPostgres && databaseUrl) {
    let managed: ManagedDatabase | null = null;
    try {
      managed = await createDatabaseFromUrl(databaseUrl);
      if (!globalForDb.__brownsugarExternalPgReady) {
        if (!globalForDb.__brownsugarExternalPgInit) {
          globalForDb.__brownsugarExternalPgInit = initializeDatabaseSchemaAndSeed(managed)
            .then(() => {
              globalForDb.__brownsugarExternalPgReady = true;
            })
            .finally(() => {
              globalForDb.__brownsugarExternalPgInit = undefined;
            });
        }
        await globalForDb.__brownsugarExternalPgInit;
      }
      const result = await operation(managed.db);
      globalForDb.__brownsugarExternalPgRetryAfter = undefined;
      return { result, dataSource: "postgres" };
    } catch {
      // Back off external Postgres retries for 60s so offline local dev stays sub-millisecond
      globalForDb.__brownsugarExternalPgRetryAfter = Date.now() + EXTERNAL_PG_COOLDOWN_MS;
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
