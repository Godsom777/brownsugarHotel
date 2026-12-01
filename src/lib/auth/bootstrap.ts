import { eq } from "drizzle-orm";
import type { AppDatabase } from "@/lib/db/client";
import { adminUsers } from "@/lib/db/schema";
import { hashPassword } from "./password";

/**
 * Ensures an initial owner account exists when `ADMIN_BOOTSTRAP_EMAIL` and
 * `ADMIN_BOOTSTRAP_PASSWORD` are configured (or provides a local non-production
 * owner account in development/test environments). Never overwrites existing users.
 */
export async function ensureBootstrapAdmin(
  db: AppDatabase,
  options: { email?: string; password?: string; nodeEnv?: string } = {},
): Promise<void> {
  const existingUsers = await db.select({ id: adminUsers.id }).from(adminUsers).limit(1);
  if (existingUsers.length > 0) {
    return;
  }

  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV ?? "development";
  const email =
    options.email ??
    process.env.ADMIN_BOOTSTRAP_EMAIL ??
    (nodeEnv !== "production" ? "owner@brownsugarhotel.com" : undefined);

  const password =
    options.password ??
    process.env.ADMIN_BOOTSTRAP_PASSWORD ??
    (nodeEnv !== "production" ? "BrownSugarDev#2026" : undefined);

  if (!email || !password) {
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const duplicate = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, normalizedEmail))
    .limit(1);

  if (duplicate.length > 0) {
    return;
  }

  const passwordHash = await hashPassword(password);
  await db.insert(adminUsers).values({
    email: normalizedEmail,
    name: "Hotel Owner",
    passwordHash,
    role: "owner",
    isActive: true,
  });
}
