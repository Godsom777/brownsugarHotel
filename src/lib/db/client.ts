import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzlePglite, type PgliteDatabase } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export type AppDatabase = PgliteDatabase<typeof schema> | PostgresJsDatabase<typeof schema>;

export interface ManagedDatabase {
  db: AppDatabase;
  execSql: (sqlText: string) => Promise<void>;
  close: () => Promise<void>;
}

/**
 * Creates an isolated in-memory PostgreSQL instance via PGlite.
 * Ideal for fast deterministic unit/integration tests and zero-daemon local fallback.
 */
export async function createInMemoryDatabase(): Promise<ManagedDatabase> {
  const client = new PGlite();
  await client.waitReady;

  const db = drizzlePglite(client, { schema });

  return {
    db,
    execSql: async (sqlText: string) => {
      await client.exec(sqlText);
    },
    close: async () => {
      await client.close();
    },
  };
}

/**
 * Creates a database connection from a DATABASE_URL.
 * - `memory://` or `pglite://` uses embedded PGlite.
 * - `postgres://` or `postgresql://` uses `postgres.js`.
 */
export async function createDatabaseFromUrl(databaseUrl: string): Promise<ManagedDatabase> {
  if (databaseUrl.startsWith("memory://") || databaseUrl.startsWith("pglite://")) {
    const dataDir = databaseUrl.replace(/^(?:memory|pglite):\/\//, "").trim();
    const client = dataDir ? new PGlite(dataDir) : new PGlite();
    await client.waitReady;
    const db = drizzlePglite(client, { schema });
    return {
      db,
      execSql: async (sqlText: string) => {
        await client.exec(sqlText);
      },
      close: async () => {
        await client.close();
      },
    };
  }

  const isLocalHost = databaseUrl.includes("localhost") || databaseUrl.includes("127.0.0.1");
  const sslDisabled = databaseUrl.includes("sslmode=disable");

  const sql = postgres(databaseUrl, {
    max: process.env.VERCEL ? 3 : 10,
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false,
    ssl: isLocalHost || sslDisabled ? false : "require",
  });

  const db = drizzlePostgres(sql, { schema });

  return {
    db,
    execSql: async (sqlText: string) => {
      await sql.unsafe(sqlText);
    },
    close: async () => {
      await sql.end();
    },
  };
}
