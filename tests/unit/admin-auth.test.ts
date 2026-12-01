import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ensureBootstrapAdmin } from "@/lib/auth/bootstrap";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createAdminSession,
  resolveSessionFromToken,
  revokeAdminSession,
} from "@/lib/auth/session";
import { listAuditLogs, writeAuditLog } from "@/lib/db/audit";
import { createInMemoryDatabase, type ManagedDatabase } from "@/lib/db/client";
import { runMigrations } from "@/lib/db/migrate";
import { adminUsers } from "@/lib/db/schema";

const SESSION_SECRET = "test-session-secret-minimum-32-characters-long-001";

describe("Phase 5 admin authentication, hashed sessions & immutable audit logs", () => {
  it("hashes passwords with scrypt and verifies them in constant time", async () => {
    const hashA = await hashPassword("BrownSugarOwner#2026");
    const hashB = await hashPassword("BrownSugarOwner#2026");

    expect(hashA).toMatch(/^scrypt\$16384\$8\$1\$/);
    expect(hashA).not.toBe(hashB); // Unique random salts

    expect(await verifyPassword("BrownSugarOwner#2026", hashA)).toBe(true);
    expect(await verifyPassword("WrongPassword#2026", hashA)).toBe(false);
    await expect(hashPassword("short")).rejects.toThrow(/at least 10 characters/);
  });

  describe("PostgreSQL session lifecycle, bootstrap safety & audit logs", () => {
    let managed: ManagedDatabase;

    beforeEach(async () => {
      managed = await createInMemoryDatabase();
      await runMigrations(managed);
    });

    afterEach(async () => {
      await managed.close();
    });

    it("refuses default dev credentials in production unless explicitly supplied", async () => {
      await ensureBootstrapAdmin(managed.db, { nodeEnv: "production" });
      const users = await managed.db.select().from(adminUsers);
      expect(users).toHaveLength(0);
    });

    it("creates hashed DB sessions, resolves active users, revokes sessions, and writes audit logs", async () => {
      await ensureBootstrapAdmin(managed.db, {
        nodeEnv: "production",
        email: "owner@brownsugarhotel.com",
        password: "StrongProdPassword#2026",
      });

      const users = await managed.db.select().from(adminUsers);
      expect(users).toHaveLength(1);
      const owner = users[0]!;
      expect(owner.role).toBe("owner");

      const session = await createAdminSession(managed.db, {
        userId: owner.id,
        secret: SESSION_SECRET,
        ipHash: "hashed-ip-value",
        userAgent: "Vitest/5",
      });

      // Stored session ID is a SHA-256 hash, never the raw token
      expect(session.sessionIdHash).not.toBe(session.rawToken);
      expect(session.sessionIdHash).toHaveLength(64);

      const resolved = await resolveSessionFromToken(managed.db, session.rawToken, SESSION_SECRET);
      expect(resolved?.user.email).toBe("owner@brownsugarhotel.com");
      expect(resolved?.user.role).toBe("owner");

      // Invalid token fails cleanly
      expect(
        await resolveSessionFromToken(managed.db, "forged-token-value-12345678", SESSION_SECRET),
      ).toBeNull();

      // Revocation invalidates token immediately
      await revokeAdminSession(managed.db, session.sessionIdHash);
      expect(
        await resolveSessionFromToken(managed.db, session.rawToken, SESSION_SECRET),
      ).toBeNull();

      // Audit logs record immutable staff actions
      await writeAuditLog(managed.db, {
        actorId: owner.id,
        actorEmail: owner.email,
        action: "menu.item_updated",
        entityType: "menu_item",
        entityId: "42",
        metadata: { beforePrice: 15000, afterPrice: 16500 },
        ipHash: "hashed-ip-value",
      });

      const logs = await listAuditLogs(managed.db, 10);
      expect(logs).toHaveLength(1);
      expect(logs[0]?.action).toBe("menu.item_updated");
      expect(logs[0]?.metadata).toEqual({ beforePrice: 15000, afterPrice: 16500 });
    });
  });
});
