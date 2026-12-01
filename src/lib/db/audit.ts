import { desc } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { auditLogs } from "./schema";

export interface AuditLogInput {
  actorId?: number | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipHash?: string | null;
}

/**
 * Appends an immutable event record to `audit_logs`.
 */
export async function writeAuditLog(db: AppDatabase, input: AuditLogInput): Promise<void> {
  await db.insert(auditLogs).values({
    actorId: input.actorId ?? null,
    actorEmail: input.actorEmail,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId ?? null,
    metadata: input.metadata ?? {},
    ipHash: input.ipHash ?? null,
  });
}

export async function listAuditLogs(db: AppDatabase, limit = 100) {
  const bounded = Math.min(Math.max(limit, 1), 250);
  return await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(bounded);
}
