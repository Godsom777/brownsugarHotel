import { type NextRequest, NextResponse } from "next/server";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { importMenuCsv } from "@/lib/db/menu-importer";
import { withAppDatabase } from "@/lib/db/runtime";

const MAX_CSV_BYTES = 256 * 1024; // 256 KiB cap

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request, {
    allowedRoles: ["owner", "manager"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Unable to read CSV payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_CSV_BYTES) {
    return NextResponse.json(
      { ok: false, error: "CSV payload exceeds 256 KiB limit." },
      { status: 413, headers: { "Cache-Control": "no-store" } },
    );
  }

  let csvText = rawBody;
  if ((request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    try {
      const parsed = JSON.parse(rawBody) as { csv?: unknown };
      if (typeof parsed.csv !== "string") {
        return NextResponse.json(
          { ok: false, error: "Expected JSON body with string field `csv`." },
          { status: 400, headers: { "Cache-Control": "no-store" } },
        );
      }
      csvText = parsed.csv;
    } catch {
      return NextResponse.json(
        { ok: false, error: "Malformed JSON body." },
        { status: 400, headers: { "Cache-Control": "no-store" } },
      );
    }
  }

  try {
    const { result: summary } = await withAppDatabase((db) =>
      importMenuCsv(db, csvText, { actorEmail: auth.admin.user.email }),
    );

    return NextResponse.json(
      { ok: true, summary },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "CSV validation failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }
}
