import { type NextRequest, NextResponse } from "next/server";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { listAuditLogs } from "@/lib/db/audit";
import { withAppDatabase } from "@/lib/db/runtime";

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { result: logs } = await withAppDatabase((db) => listAuditLogs(db, 100));

  return NextResponse.json(
    { ok: true, logs },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
