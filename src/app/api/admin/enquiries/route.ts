import { type NextRequest, NextResponse } from "next/server";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { listEnquiries } from "@/lib/db/enquiries";
import { withAppDatabase } from "@/lib/db/runtime";
import type { EnquiryStatus } from "@/lib/db/schema";

const VALID_STATUSES = new Set<EnquiryStatus>(["pending", "contacted", "confirmed", "archived"]);

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const rawStatus = request.nextUrl.searchParams.get("status");
  const status =
    rawStatus && VALID_STATUSES.has(rawStatus as EnquiryStatus)
      ? (rawStatus as EnquiryStatus)
      : undefined;

  const { result: rows } = await withAppDatabase((db) => listEnquiries(db, { status, limit: 100 }));

  return NextResponse.json(
    { ok: true, enquiries: rows },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
