import { eq } from "drizzle-orm";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAdminRequest } from "@/lib/auth/session";
import { writeAuditLog } from "@/lib/db/audit";
import { ALLOWED_DIETARY_TAGS, slugify } from "@/lib/db/csv-parser";
import { getFullMenu } from "@/lib/db/menu-importer";
import { normalizeMenuItemName } from "@/lib/db/menu-name-normalizer";
import { withAppDatabase } from "@/lib/db/runtime";
import { menuCategories, menuItems } from "@/lib/db/schema";
import { getServerEnv } from "@/lib/env/server";
import { extractClientIp, hashClientIp } from "@/lib/security/abuse";

const createMenuItemSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(400).optional().default(""),
  priceNaira: z.coerce.number().int().positive().max(50_000_000),
  dietaryTags: z.array(z.enum(ALLOWED_DIETARY_TAGS)).optional().default([]),
  isAvailable: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).max(10_000).optional().default(50),
});

export async function GET(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { result: categories } = await withAppDatabase((db) => getFullMenu(db));
  return NextResponse.json(
    { ok: true, categories },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const auth = await authenticateAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status, headers: { "Cache-Control": "no-store" } },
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

  const parsed = createMenuItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: z.prettifyError(parsed.error) },
      { status: 422, headers: { "Cache-Control": "no-store" } },
    );
  }

  const data = parsed.data;
  const { SESSION_SECRET } = getServerEnv();
  const ipHash = hashClientIp(extractClientIp(request.headers), SESSION_SECRET);

  try {
    const { result: created } = await withAppDatabase(async (db) => {
      const cat = await db
        .select()
        .from(menuCategories)
        .where(eq(menuCategories.id, data.categoryId))
        .limit(1);

      if (!cat[0]) {
        throw new Error("CATEGORY_NOT_FOUND");
      }

      const normalizedName = normalizeMenuItemName(data.name);
      const itemSlug = `${cat[0].slug}--${slugify(normalizedName)}`;
      const inserted = await db
        .insert(menuItems)
        .values({
          slug: itemSlug,
          categoryId: data.categoryId,
          name: normalizedName,
          description: data.description,
          priceNaira: data.priceNaira,
          dietaryTags: data.dietaryTags,
          isAvailable: data.isAvailable,
          isFeatured: data.dietaryTags.includes("signature"),
          sortOrder: data.sortOrder,
        })
        .returning();

      const item = inserted[0];
      if (!item) {
        throw new Error("INSERT_FAILED");
      }

      await writeAuditLog(db, {
        actorId: auth.admin.user.id,
        actorEmail: auth.admin.user.email,
        action: "menu.item_created",
        entityType: "menu_item",
        entityId: String(item.id),
        metadata: { name: item.name, priceNaira: item.priceNaira },
        ipHash,
      });

      return item;
    });

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    if (message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json(
        { ok: false, error: "Selected menu category does not exist." },
        { status: 404, headers: { "Cache-Control": "no-store" } },
      );
    }
    return NextResponse.json(
      { ok: false, error: "Unable to create menu item (check for duplicate dish name)." },
      { status: 409, headers: { "Cache-Control": "no-store" } },
    );
  }
}
