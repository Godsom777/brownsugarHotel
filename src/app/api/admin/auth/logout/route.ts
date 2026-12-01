import { type NextRequest, NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  authenticateAdminRequest,
  revokeAdminSession,
} from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/audit";
import { withAppDatabase } from "@/lib/db/runtime";
import { getServerEnv } from "@/lib/env/server";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { SESSION_SECRET } = getServerEnv();
  const ipHash = hashClientIp(extractClientIp(request.headers), SESSION_SECRET);

  await withAppDatabase(async (db) => {
    await revokeAdminSession(db, auth.admin.sessionIdHash);
    await writeAuditLog(db, {
      actorId: auth.admin.user.id,
      actorEmail: auth.admin.user.email,
      action: "auth.logout",
      entityType: "admin_user",
      entityId: String(auth.admin.user.id),
      ipHash,
    });
  });

  const response = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(0),
  });

  return response;
}
