import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { withAppDatabase } from "@/lib/db/runtime";

export async function GET() {
  const startedAt = Date.now();

  try {
    const { dataSource } = await withAppDatabase(async (db) => {
      await db.execute(sql`SELECT 1 AS ok`);
    });

    return NextResponse.json(
      {
        ok: true,
        status: "healthy",
        database: "ok",
        dataSource,
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      },
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        status: "degraded",
        database: "unreachable",
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
}
