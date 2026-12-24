import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/audit";
import { ALLOWED_DIETARY_TAGS } from "@/lib/db/csv-parser";
import { normalizeMenuItemName } from "@/lib/db/menu-name-normalizer";
import { withAppDatabase } from "@/lib/db/runtime";
import { menuItems } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env/server";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const updateMenuItemSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(400).optional(),
    priceNaira: z.coerce.number().int().positive().max(50_000_000).optional(),
    dietaryTags: z.array(z.enum(ALLOWED_DIETARY_TAGS)).optional(),
    isAvailable: z.boolean().optional(),
    sortOrder: z.coerce.number().int().min(0).max(10_000).optional(),
  })
  .refine((obj) => Object.keys(obj).length > 0, "At least one field must be updated.");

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
  const itemId = Number(rawId);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Invalid menu item ID." },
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

  const parsed = updateMenuItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: z.prettifyError(parsed.error) },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { SESSION_SECRET } = getServerEnv();
  const ipHash = hashClientIp(extractClientIp(request.headers), SESSION_SECRET);
  const updates = {
    ...parsed.data,
    ...(parsed.data.name ? { name: normalizeMenuItemName(parsed.data.name) } : {}),
  };

  const { result: updated } = await withAppDatabase(async (db) => {
    const existing = await db.select().from(menuItems).where(eq(menuItems.id, itemId)).limit(1);
    if (!existing[0]) {
      return null;
    }

    const before = {
      name: existing[0].name,
      priceNaira: existing[0].priceNaira,
      isAvailable: existing[0].isAvailable,
    };

    const nextRows = await db
      .update(menuItems)
      .set({
        ...updates,
        isFeatured: updates.dietaryTags
          ? updates.dietaryTags.includes("signature")
          : existing[0].isFeatured,
        updatedAt: new Date(),
      })
      .where(eq(menuItems.id, itemId))
      .returning();

    const item = nextRows[0] ?? null;
    if (item) {
      await writeAuditLog(db, {
        actorId: auth.admin.user.id,
        actorEmail: auth.admin.user.email,
        action: "menu.item_updated",
        entityType: "menu_item",
        entityId: String(item.id),
        metadata: {
          before,
          after: {
            name: item.name,
            priceNaira: item.priceNaira,
            isAvailable: item.isAvailable,
          },
        },
        ipHash,
      });
    }
    return item;
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "Menu item not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, item: updated },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await authenticateAdminRequest(request, {
    allowedRoles: ["owner", "manager"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { id: rawId } = await context.params;
  const itemId = Number(rawId);
  if (!Number.isInteger(itemId) || itemId <= 0) {
    return NextResponse.json(
      { ok: false, error: "Invalid menu item ID." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { SESSION_SECRET } = getServerEnv();
  const ipHash = hashClientIp(extractClientIp(request.headers), SESSION_SECRET);

  const { result: deleted } = await withAppDatabase(async (db) => {
    const existing = await db.select().from(menuItems).where(eq(menuItems.id, itemId)).limit(1);
    if (!existing[0]) {
      return null;
    }

    await db.delete(menuItems).where(eq(menuItems.id, itemId));

    await writeAuditLog(db, {
      actorId: auth.admin.user.id,
      actorEmail: auth.admin.user.email,
      action: "menu.item_deleted",
      entityType: "menu_item",
      entityId: String(itemId),
      metadata: { name: existing[0].name, priceNaira: existing[0].priceNaira },
      ipHash,
    });

    return existing[0];
  });

  if (!deleted) {
    return NextResponse.json(
      { ok: false, error: "Menu item not found." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    { ok: true, deletedId: itemId },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
