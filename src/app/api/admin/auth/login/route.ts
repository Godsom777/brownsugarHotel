import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ensureBootstrapAdmin } from "@/lib/auth/bootstrap";
import { verifyPassword } from "@/lib/auth/password";
import {
  adminLoginRateLimiter,
  buildSessionCookieOptions,
  createAdminSession,
} from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/audit";
import { withAppDatabase } from "@/lib/db/runtime";
import { adminUsers } from "@/lib/db/schema";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import { extractClientIp, hashClientIp, verifySameOriginRequest } from "@/lib/security/abuse";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const serverEnv = getServerEnv();
  const clientEnv = getClientEnv();

  const allowedOrigins = [clientEnv.NEXT_PUBLIC_APP_URL, request.nextUrl.origin];
  if (!verifySameOriginRequest(request.headers, allowedOrigins)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin login attempt rejected." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const ipHash = hashClientIp(clientIp, serverEnv.SESSION_SECRET);

  // Strict brute-force limit: max 8 attempts per 15 minutes per salted IP
  const rate = adminLoginRateLimiter.check(ipHash, 8, 900);
  if (!rate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many sign-in attempts. Please try again later." },
      {
        status: 429,
        headers: {
          "Cache-Control": "no-store",
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Invalid email or password." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { email, password } = parsed.data;
  const userAgent = request.headers.get("user-agent") ?? "";

  const { result } = await withAppDatabase(async (db) => {
    await ensureBootstrapAdmin(db);

    const rows = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);

    const user = rows[0];
    if (!user || !user.isActive) {
      await writeAuditLog(db, {
        actorEmail: email,
        action: "auth.login_failed",
        entityType: "admin_user",
        metadata: { reason: "unknown_or_inactive" },
        ipHash,
      });
      return null;
    }

    const validPassword = await verifyPassword(password, user.passwordHash);
    if (!validPassword) {
      await writeAuditLog(db, {
        actorId: user.id,
        actorEmail: user.email,
        action: "auth.login_failed",
        entityType: "admin_user",
        entityId: String(user.id),
        metadata: { reason: "invalid_password" },
        ipHash,
      });
      return null;
    }

    const session = await createAdminSession(db, {
      userId: user.id,
      secret: serverEnv.SESSION_SECRET,
      ipHash,
      userAgent,
    });

    await writeAuditLog(db, {
      actorId: user.id,
      actorEmail: user.email,
      action: "auth.login_success",
      entityType: "admin_user",
      entityId: String(user.id),
      metadata: { role: user.role },
      ipHash,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      session,
    };
  });

  if (!result) {
    return NextResponse.json(
      { ok: false, error: "Invalid email or password." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const response = NextResponse.json(
    { ok: true, user: result.user },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );

  response.cookies.set(
    buildSessionCookieOptions(result.session.expiresAt).name,
    result.session.rawToken,
    buildSessionCookieOptions(result.session.expiresAt),
  );

  return response;
}
