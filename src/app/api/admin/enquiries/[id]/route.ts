import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/audit";
import { withAppDatabase } from "@/lib/db/runtime";
import { enquiries } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env/server";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const statusSchema = z.object({
  status: z.enum(["pending", "contacted", "confirmed", "archived"]),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id: rawId } = await context.params;
  const enquiryId = Number(rawId);
  if (!Number.isInteger(enquiryId) || enquiryId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Invalid enquiry ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed JSON body." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid enquiry status." },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { SESSION_SECRET } = getServerEnv();
  const ipHash = hashClientIp(extractClientIp(request.headers), SESSION_SECRET);

  const { result: updated } = await withAppDatabase(async (db) => {
    const existing = await db.select().from(enquiries).where(eq(enquiries.id, enquiryId)).limit(1);
    if (!existing[0]) {
      return null;
    }

    const previousStatus = existing[0].status;
    const rows = await db
      .update(enquiries)
      .set({
        status: parsed.data.status,
        updatedAt: new Date(),
      })
      .where(eq(enquiries.id, enquiryId))
      .returning();

    const record = rows[0] ?? null;
    if (record) {
      await writeAuditLog(db, {
        actorId: auth.admin.user.id,
        actorEmail: auth.admin.user.email,
        action: "enquiry.status_updated",
        entityType: "enquiry",
        entityId: String(record.id),
        metadata: {
          guestName: record.guestName,
          from: previousStatus,
          to: record.status,
        },
        ipHash,
      });
    }
    return record;
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Enquiry not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, enquiry: updated },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
