import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { AppDatabase } from "@/lib/db/client";
import { withAppDatabase } from "@/lib/db/runtime";
import { type AdminRole, adminSessions, adminUsers } from "@/lib/db/schema";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import { SlidingWindowRateLimiter, verifySameOriginRequest } from "@/lib/security/abuse";

export const ADMIN_SESSION_COOKIE = "bsh_admin_session";
export const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours

// Dedicated strict rate limiter for admin login brute-force protection
export const adminLoginRateLimiter = new SlidingWindowRateLimiter();

export interface AuthenticatedAdmin {
  sessionIdHash: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: AdminRole;
  };
}

export function hashSessionToken(rawToken: string, secret: string): string {
  return createHash("sha256").update(`${secret}:session:${rawToken}`).digest("hex");
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function createAdminSession(
  db: AppDatabase,
  params: {
    userId: number;
    secret: string;
    ipHash: string;
    userAgent: string;
  },
): Promise<{ rawToken: string; sessionIdHash: string; expiresAt: Date }> {
  const rawToken = generateSessionToken();
  const sessionIdHash = hashSessionToken(rawToken, params.secret);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);

  await db.insert(adminSessions).values({
    id: sessionIdHash,
    userId: params.userId,
    expiresAt,
    ipHash: params.ipHash,
    userAgent: params.userAgent.slice(0, 300),
  });

  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date(), updatedAt: new Date() })
    .where(eq(adminUsers.id, params.userId));

  return { rawToken, sessionIdHash, expiresAt };
}

export async function resolveSessionFromToken(
  db: AppDatabase,
  rawToken: string,
  secret: string,
): Promise<AuthenticatedAdmin | null> {
  if (!rawToken || rawToken.length < 20) {
    return null;
  }

  const sessionIdHash = hashSessionToken(rawToken, secret);
  const now = new Date();

  const rows = await db
    .select({
      sessionIdHash: adminSessions.id,
      userId: adminUsers.id,
      email: adminUsers.email,
      name: adminUsers.name,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
    })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminSessions.userId, adminUsers.id))
    .where(and(eq(adminSessions.id, sessionIdHash), gt(adminSessions.expiresAt, now)))
    .limit(1);

  const match = rows[0];
  if (!match || !match.isActive) {
    return null;
  }

  return {
    sessionIdHash: match.sessionIdHash,
    user: {
      id: match.userId,
      email: match.email,
      name: match.name,
      role: match.role,
    },
  };
}

export async function revokeAdminSession(db: AppDatabase, sessionIdHash: string): Promise<void> {
  await db.delete(adminSessions).where(eq(adminSessions.id, sessionIdHash));
}

export function buildSessionCookieOptions(expiresAt: Date) {
  const isLocalhost = (process.env.NEXT_PUBLIC_APP_URL ?? "").startsWith("http://localhost");
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production" && !isLocalhost,
    path: "/",
    expires: expiresAt,
  };
}

/**
 * Server Component helper to read the active authenticated admin session.
 */
export async function getCurrentAdminSession(): Promise<AuthenticatedAdmin | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const { SESSION_SECRET } = getServerEnv();
  const { result } = await withAppDatabase((db) =>
    resolveSessionFromToken(db, rawToken, SESSION_SECRET),
  );
  return result;
}

/**
 * API route guard enforcing authenticated session, optional RBAC role check,
 * and same-origin CSRF validation on mutating verbs.
 */
export async function authenticateAdminRequest(
  request: NextRequest,
  options: { allowedRoles?: AdminRole[]; requireSameOrigin?: boolean } = {},
): Promise<{ ok: true; admin: AuthenticatedAdmin } | { ok: false; status: number; error: string }> {
  const method = request.method.toUpperCase();
  const isMutating =
    method === "POST" || method === "PATCH" || method === "PUT" || method === "DELETE";

  if (options.requireSameOrigin ?? isMutating) {
    const { NEXT_PUBLIC_APP_URL } = getClientEnv();
    const allowedOrigins = [NEXT_PUBLIC_APP_URL, request.nextUrl.origin];
    if (!verifySameOriginRequest(request.headers, allowedOrigins)) {
      return { ok: false, status: 403, error: "Cross-origin admin request rejected." };
    }
  }

  const rawToken = request.cookies.get(ADMIN_SESSION_COOKIE)?.value;
  if (!rawToken) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const { SESSION_SECRET } = getServerEnv();
  const { result: admin } = await withAppDatabase((db) =>
    resolveSessionFromToken(db, rawToken, SESSION_SECRET),
  );

  if (!admin) {
    return { ok: false, status: 401, error: "Session expired or invalid." };
  }

  if (options.allowedRoles && !options.allowedRoles.includes(admin.user.role)) {
    return { ok: false, status: 403, error: "Insufficient role permissions for this action." };
  }

  return { ok: true, admin };
}
