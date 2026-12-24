import { createHmac, timingSafeEqual } from "node:crypto";
import { eq, inArray, notInArray } from "drizzle-orm";
import { z } from "zod";
import { writeAuditLog } from "@/lib/db/audit";
import type { AppDatabase } from "@/lib/db/client";
import { slugify } from "@/lib/db/csv-parser";
import { normalizeMenuItemName } from "@/lib/db/menu-name-normalizer";
import { integrationSyncState, menuCategories, menuItems } from "@/lib/db/schema";

export const SHARPTABLE_SOURCE = "sharptable";
const MAX_WEBHOOK_SKEW_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 15_000;

const externalIdSchema = z
  .union([z.string().trim().min(1), z.number().int()])
  .transform((value) => String(value));

export const sharpTableCategorySchema = z.object({
  id: externalIdSchema,
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().nullable().optional(),
  description: z.string().trim().nullable().optional(),
  sort_order: z.coerce.number().int().min(0).optional().default(0),
  is_active: z.boolean().optional().default(true),
  updated_at: z.string().nullable().optional(),
});

export const sharpTableItemSchema = z.object({
  id: externalIdSchema,
  category_id: externalIdSchema,
  category_name: z.string().trim().nullable().optional(),
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().nullable().optional(),
  price: z.union([z.number(), z.string()]).transform((value, ctx) => {
    const numeric =
      typeof value === "number"
        ? value
        : Number(
            String(value)
              .replace(/^(?:₦|NGN)\s*/i, "")
              .replace(/[,\s]/g, ""),
          );
    if (!Number.isFinite(numeric) || numeric <= 0 || numeric > 50_000_000) {
      ctx.addIssue({
        code: "custom",
        message: `Invalid SharpTable Naira price: "${String(value)}"`,
      });
      return z.NEVER;
    }
    return Math.round(numeric);
  }),
  currency: z.string().trim().optional().default("NGN"),
  is_available: z.boolean().optional().default(true),
  in_stock: z.boolean().optional().default(true),
  image_url: z.string().nullable().optional(),
  sort_order: z.coerce.number().int().min(0).optional().default(0),
  updated_at: z.string().nullable().optional(),
});

export const sharpTableMenuResponseSchema = z.object({
  categories: z.array(sharpTableCategorySchema),
  items: z.array(sharpTableItemSchema),
});

export type SharpTableMenuPayload = z.infer<typeof sharpTableMenuResponseSchema>;

export const sharpTableWebhookPayloadSchema = z.object({
  event: z.string().trim().min(1),
  tenant: z.string().trim().min(1),
  branch: z.string().trim().min(1),
  timestamp: z.string().trim().optional(),
});

export type SharpTableWebhookPayload = z.infer<typeof sharpTableWebhookPayloadSchema>;

export interface VerifyWebhookInput {
  rawBody: string;
  signatureHeader: string | null;
  eventHeader: string | null;
  deliveryHeader: string | null;
  timestampHeader: string | null;
  secret: string;
  expectedTenant: string;
  expectedBranch: string;
  nowMs?: number;
}

export type VerifyWebhookResult =
  | {
      ok: true;
      payload: SharpTableWebhookPayload;
      deliveryId: string | null;
    }
  | {
      ok: false;
      status: 400 | 401;
      error: string;
    };

/**
 * Computes SharpTable's webhook signature format: `sha256=<hmac-sha256-hex>`.
 */
export function computeSharpTableSignature(rawBody: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  return `sha256=${digest}`;
}

/**
 * Verifies SharpTable HMAC-SHA256 signature, replay timestamp window, event name, and tenant/branch scope.
 */
export function verifySharpTableWebhook(input: VerifyWebhookInput): VerifyWebhookResult {
  const {
    rawBody,
    signatureHeader,
    eventHeader,
    deliveryHeader,
    timestampHeader,
    secret,
    expectedTenant,
    expectedBranch,
    nowMs = Date.now(),
  } = input;

  if (!signatureHeader) {
    return { ok: false, status: 401, error: "Missing X-SharpTable-Signature header." };
  }

  const match = /^sha256=([a-f0-9]{64})$/i.exec(signatureHeader.trim());
  if (!match?.[1]) {
    return { ok: false, status: 401, error: "Malformed X-SharpTable-Signature header." };
  }

  const expectedHex = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const receivedBuf = Buffer.from(match[1].toLowerCase(), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");

  if (receivedBuf.length !== expectedBuf.length || !timingSafeEqual(receivedBuf, expectedBuf)) {
    return { ok: false, status: 401, error: "Invalid webhook signature." };
  }

  if (timestampHeader) {
    const parsedTime = Date.parse(timestampHeader);
    if (!Number.isFinite(parsedTime)) {
      return { ok: false, status: 400, error: "Invalid X-SharpTable-Timestamp header." };
    }
    if (Math.abs(nowMs - parsedTime) > MAX_WEBHOOK_SKEW_MS) {
      return { ok: false, status: 401, error: "Webhook timestamp outside allowed replay window." };
    }
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return { ok: false, status: 400, error: "Malformed JSON webhook body." };
  }

  const parsedPayload = sharpTableWebhookPayloadSchema.safeParse(parsedJson);
  if (!parsedPayload.success) {
    return { ok: false, status: 400, error: "Webhook payload failed schema validation." };
  }

  const payload = parsedPayload.data;
  if (eventHeader && eventHeader.trim() !== payload.event) {
    return {
      ok: false,
      status: 400,
      error: "X-SharpTable-Event header does not match payload event.",
    };
  }

  if (payload.tenant !== expectedTenant || payload.branch !== expectedBranch) {
    return {
      ok: false,
      status: 400,
      error: `Unexpected SharpTable tenant/branch (${payload.tenant}/${payload.branch}).`,
    };
  }

  return {
    ok: true,
    payload,
    deliveryId: deliveryHeader?.trim() || null,
  };
}

export interface SharpTableSyncSummary {
  status: "synced" | "not_modified";
  provider: string;
  etag: string | null;
  categoriesCreated: number;
  categoriesUpdated: number;
  categoriesDeactivated: number;
  itemsCreated: number;
  itemsUpdated: number;
  itemsRemoved: number;
  itemsSkipped: number;
  totalItems: number;
}

export interface ApplySharpTableSnapshotOptions {
  providerKey: string;
  etag?: string | null;
  deliveryId?: string | null;
  trigger: "webhook" | "scheduled" | "admin";
  actorEmail?: string;
  actorId?: number | null;
  ipHash?: string | null;
}

function safeSlug(raw: string, fallbackPrefix: string, fallbackId: string): string {
  try {
    return slugify(raw);
  } catch {
    return `${fallbackPrefix}-${slugify(fallbackId)}`;
  }
}

function claimUniqueSlug(
  desiredSlug: string,
  ownId: number | null,
  occupiedSlugs: Map<string, number>,
  disambiguator: string,
  maxLength: number,
): string {
  const trimmedDesired = desiredSlug.slice(0, maxLength);
  const currentOwner = occupiedSlugs.get(trimmedDesired);
  if (currentOwner === undefined || (ownId !== null && currentOwner === ownId)) {
    return trimmedDesired;
  }

  const suffix = `-${safeSlug(disambiguator, "id", "item")}`.slice(0, 32);
  let candidate = `${trimmedDesired.slice(0, Math.max(1, maxLength - suffix.length))}${suffix}`;
  let counter = 2;
  while (occupiedSlugs.has(candidate) && occupiedSlugs.get(candidate) !== ownId) {
    const numSuffix = `-${counter}`;
    candidate = `${trimmedDesired.slice(0, Math.max(1, maxLength - suffix.length - numSuffix.length))}${suffix}${numSuffix}`;
    counter++;
  }
  return candidate;
}

/**
 * Reconciles a validated SharpTable menu snapshot into `menu_categories` and `menu_items`,
 * matching by `(external_source, external_id)` first and falling back to slug on initial link.
 */
export async function applySharpTableMenuSnapshot(
  db: AppDatabase,
  payload: SharpTableMenuPayload,
  options: ApplySharpTableSnapshotOptions,
): Promise<SharpTableSyncSummary> {
  if (payload.categories.length === 0 || payload.items.length === 0) {
    throw new Error(
      "Refusing to apply empty SharpTable menu payload (categories and items must be non-empty).",
    );
  }

  const now = new Date();
  const existingCategories = await db.select().from(menuCategories);
  const existingItems = await db.select().from(menuItems);

  const catByExternalId = new Map<string, (typeof existingCategories)[number]>();
  const catBySlug = new Map<string, (typeof existingCategories)[number]>();
  const occupiedCatSlugs = new Map<string, number>();

  for (const cat of existingCategories) {
    occupiedCatSlugs.set(cat.slug, cat.id);
    catBySlug.set(cat.slug, cat);
    if (cat.externalSource === SHARPTABLE_SOURCE && cat.externalId) {
      catByExternalId.set(cat.externalId, cat);
    }
  }

  const dbCategoryIdByExternalId = new Map<string, number>();
  const dbCategorySlugByExternalId = new Map<string, string>();
  const syncedCategoryIds = new Set<number>();

  let categoriesCreated = 0;
  let categoriesUpdated = 0;

  for (let i = 0; i < payload.categories.length; i++) {
    const cat = payload.categories[i]!;
    const desiredSlug = safeSlug(cat.slug || cat.name, "category", cat.id);
    const existing = catByExternalId.get(cat.id) ?? catBySlug.get(desiredSlug);
    const sortOrder = cat.sort_order;

    if (existing) {
      const targetSlug = claimUniqueSlug(desiredSlug, existing.id, occupiedCatSlugs, cat.id, 120);
      if (targetSlug !== existing.slug) {
        occupiedCatSlugs.delete(existing.slug);
        occupiedCatSlugs.set(targetSlug, existing.id);
      }

      const nextDescription =
        cat.description && cat.description.trim().length > 0
          ? cat.description.trim()
          : existing.description;

      await db
        .update(menuCategories)
        .set({
          slug: targetSlug,
          name: cat.name,
          description: nextDescription,
          sortOrder,
          isActive: cat.is_active,
          externalSource: SHARPTABLE_SOURCE,
          externalId: cat.id,
          updatedAt: now,
        })
        .where(eq(menuCategories.id, existing.id));

      dbCategoryIdByExternalId.set(cat.id, existing.id);
      dbCategorySlugByExternalId.set(cat.id, targetSlug);
      syncedCategoryIds.add(existing.id);
      categoriesUpdated++;
    } else {
      const targetSlug = claimUniqueSlug(desiredSlug, null, occupiedCatSlugs, cat.id, 120);
      const inserted = await db
        .insert(menuCategories)
        .values({
          slug: targetSlug,
          name: cat.name,
          description: cat.description?.trim() || null,
          sortOrder,
          isActive: cat.is_active,
          externalSource: SHARPTABLE_SOURCE,
          externalId: cat.id,
        })
        .returning();

      const created = inserted[0];
      if (!created) {
        throw new Error(`Failed to insert SharpTable category "${cat.name}".`);
      }

      occupiedCatSlugs.set(targetSlug, created.id);
      dbCategoryIdByExternalId.set(cat.id, created.id);
      dbCategorySlugByExternalId.set(cat.id, targetSlug);
      syncedCategoryIds.add(created.id);
      categoriesCreated++;
    }
  }

  // Match incoming items against existing rows before pruning removed ones
  const itemByExternalId = new Map<string, (typeof existingItems)[number]>();
  const itemBySlug = new Map<string, (typeof existingItems)[number]>();
  const occupiedItemSlugs = new Map<string, number>();

  for (const item of existingItems) {
    occupiedItemSlugs.set(item.slug, item.id);
    itemBySlug.set(item.slug, item);
    if (item.externalSource === SHARPTABLE_SOURCE && item.externalId) {
      itemByExternalId.set(item.externalId, item);
    }
  }

  interface ResolvedIncomingItem {
    raw: (typeof payload.items)[number];
    normalizedName: string;
    categoryId: number;
    categorySlug: string;
    desiredSlug: string;
    sortOrder: number;
    existing: (typeof existingItems)[number] | undefined;
  }

  const resolvedItems: ResolvedIncomingItem[] = [];
  const matchedExistingItemIds = new Set<number>();
  let itemsSkipped = 0;

  for (let i = 0; i < payload.items.length; i++) {
    const raw = payload.items[i]!;
    const categoryId = dbCategoryIdByExternalId.get(raw.category_id);
    const categorySlug = dbCategorySlugByExternalId.get(raw.category_id);

    if (!categoryId || !categorySlug) {
      itemsSkipped++;
      continue;
    }

    const normalizedName = normalizeMenuItemName(raw.name);
    const desiredSlug = `${categorySlug}--${safeSlug(normalizedName, "item", raw.id)}`.slice(
      0,
      200,
    );
    const candidateByExt = itemByExternalId.get(raw.id);
    const candidateBySlug = itemBySlug.get(desiredSlug);
    const existing =
      candidateByExt && !matchedExistingItemIds.has(candidateByExt.id)
        ? candidateByExt
        : candidateBySlug && !matchedExistingItemIds.has(candidateBySlug.id)
          ? candidateBySlug
          : undefined;

    if (existing) {
      matchedExistingItemIds.add(existing.id);
    }

    resolvedItems.push({
      raw,
      normalizedName,
      categoryId,
      categorySlug,
      desiredSlug,
      sortOrder: raw.sort_order,
      existing,
    });
  }

  if (resolvedItems.length === 0) {
    throw new Error("No SharpTable items matched any valid category; aborting sync.");
  }

  // Delete removed items first to free their slugs before renames/inserts
  const itemIdsToRemove = existingItems
    .filter((item) => !matchedExistingItemIds.has(item.id))
    .map((item) => item.id);

  let itemsRemoved = 0;
  if (itemIdsToRemove.length > 0) {
    await db.delete(menuItems).where(inArray(menuItems.id, itemIdsToRemove));
    itemsRemoved = itemIdsToRemove.length;
    for (const item of existingItems) {
      if (!matchedExistingItemIds.has(item.id)) {
        occupiedItemSlugs.delete(item.slug);
      }
    }
  }

  let itemsCreated = 0;
  let itemsUpdated = 0;

  for (const entry of resolvedItems) {
    const { raw, normalizedName, categoryId, desiredSlug, sortOrder, existing } = entry;
    const isAvailable = raw.is_available && raw.in_stock;

    if (existing) {
      const targetSlug = claimUniqueSlug(desiredSlug, existing.id, occupiedItemSlugs, raw.id, 200);
      if (targetSlug !== existing.slug) {
        occupiedItemSlugs.delete(existing.slug);
        occupiedItemSlugs.set(targetSlug, existing.id);
      }

      const nextDescription =
        raw.description && raw.description.trim().length > 0
          ? raw.description.trim().slice(0, 400)
          : existing.description;

      await db
        .update(menuItems)
        .set({
          slug: targetSlug,
          categoryId,
          name: normalizedName,
          description: nextDescription,
          priceNaira: raw.price,
          isAvailable,
          sortOrder,
          externalSource: SHARPTABLE_SOURCE,
          externalId: raw.id,
          updatedAt: now,
        })
        .where(eq(menuItems.id, existing.id));

      itemsUpdated++;
    } else {
      const targetSlug = claimUniqueSlug(desiredSlug, null, occupiedItemSlugs, raw.id, 200);
      const inserted = await db
        .insert(menuItems)
        .values({
          slug: targetSlug,
          categoryId,
          name: normalizedName,
          description: raw.description?.trim().slice(0, 400) ?? "",
          priceNaira: raw.price,
          dietaryTags: [],
          isAvailable,
          isFeatured: false,
          sortOrder,
          externalSource: SHARPTABLE_SOURCE,
          externalId: raw.id,
        })
        .returning();

      const created = inserted[0];
      if (created) {
        occupiedItemSlugs.set(targetSlug, created.id);
      }
      itemsCreated++;
    }
  }

  // Deactivate categories absent from SharpTable
  const syncedCategoryIdList = Array.from(syncedCategoryIds);
  let categoriesDeactivated = 0;
  const staleCategories = existingCategories.filter(
    (cat) => cat.isActive && !syncedCategoryIds.has(cat.id),
  );
  if (staleCategories.length > 0 && syncedCategoryIdList.length > 0) {
    await db
      .update(menuCategories)
      .set({ isActive: false, updatedAt: now })
      .where(notInArray(menuCategories.id, syncedCategoryIdList));
    categoriesDeactivated = staleCategories.length;
  }

  const summary: SharpTableSyncSummary = {
    status: "synced",
    provider: options.providerKey,
    etag: options.etag ?? null,
    categoriesCreated,
    categoriesUpdated,
    categoriesDeactivated,
    itemsCreated,
    itemsUpdated,
    itemsRemoved,
    itemsSkipped,
    totalItems: resolvedItems.length,
  };

  await db
    .insert(integrationSyncState)
    .values({
      provider: options.providerKey,
      etag: options.etag ?? null,
      lastDeliveryId: options.deliveryId ?? null,
      lastSyncedAt: now,
      lastStatus: "synced",
      lastSummary: summary as unknown as Record<string, unknown>,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: integrationSyncState.provider,
      set: {
        etag: options.etag ?? null,
        lastDeliveryId: options.deliveryId ?? null,
        lastSyncedAt: now,
        lastStatus: "synced",
        lastSummary: summary as unknown as Record<string, unknown>,
        updatedAt: now,
      },
    });

  await writeAuditLog(db, {
    actorId: options.actorId ?? null,
    actorEmail: options.actorEmail ?? "sharptable-sync@brownsugarhotel.com",
    action: "menu.sharptable_sync",
    entityType: "menu",
    entityId: options.providerKey,
    metadata: {
      trigger: options.trigger,
      deliveryId: options.deliveryId ?? null,
      ...summary,
    },
    ipHash: options.ipHash ?? null,
  });

  return summary;
}

export interface SyncSharpTableMenuOptions {
  apiUrl: string;
  apiKey: string;
  tenant: string;
  branch: string;
  trigger: "webhook" | "scheduled" | "admin";
  force?: boolean;
  deliveryId?: string | null;
  actorEmail?: string;
  actorId?: number | null;
  ipHash?: string | null;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches the latest menu from SharpTable's read-only API using ETag / If-None-Match
 * and applies any updates into PostgreSQL.
 */
export async function syncSharpTableMenu(
  db: AppDatabase,
  options: SyncSharpTableMenuOptions,
): Promise<SharpTableSyncSummary> {
  const providerKey = `${SHARPTABLE_SOURCE}:${options.tenant}:${options.branch}`;
  const existingStateRows = await db
    .select()
    .from(integrationSyncState)
    .where(eq(integrationSyncState.provider, providerKey))
    .limit(1);

  const existingState = existingStateRows[0];
  const headers: Record<string, string> = {
    Authorization: `Bearer ${options.apiKey}`,
    Accept: "application/json",
  };

  if (!options.force && existingState?.etag) {
    headers["If-None-Match"] = existingState.etag;
  }

  const fetchFn = options.fetchImpl ?? fetch;
  const response = await fetchFn(options.apiUrl, {
    method: "GET",
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(options.timeoutMs ?? FETCH_TIMEOUT_MS),
  });

  if (response.status === 304) {
    const now = new Date();
    const summary: SharpTableSyncSummary = {
      status: "not_modified",
      provider: providerKey,
      etag: existingState?.etag ?? null,
      categoriesCreated: 0,
      categoriesUpdated: 0,
      categoriesDeactivated: 0,
      itemsCreated: 0,
      itemsUpdated: 0,
      itemsRemoved: 0,
      itemsSkipped: 0,
      totalItems: 0,
    };

    await db
      .insert(integrationSyncState)
      .values({
        provider: providerKey,
        etag: existingState?.etag ?? null,
        lastDeliveryId: options.deliveryId ?? existingState?.lastDeliveryId ?? null,
        lastSyncedAt: now,
        lastStatus: "not_modified",
        lastSummary: summary as unknown as Record<string, unknown>,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: integrationSyncState.provider,
        set: {
          lastDeliveryId: options.deliveryId ?? existingState?.lastDeliveryId ?? null,
          lastSyncedAt: now,
          lastStatus: "not_modified",
          lastSummary: summary as unknown as Record<string, unknown>,
          updatedAt: now,
        },
      });

    return summary;
  }

  if (!response.ok) {
    const now = new Date();
    await db
      .insert(integrationSyncState)
      .values({
        provider: providerKey,
        etag: existingState?.etag ?? null,
        lastDeliveryId: options.deliveryId ?? existingState?.lastDeliveryId ?? null,
        lastSyncedAt: existingState?.lastSyncedAt ?? null,
        lastStatus: "error",
        lastSummary: { httpStatus: response.status },
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: integrationSyncState.provider,
        set: {
          lastStatus: "error",
          lastSummary: { httpStatus: response.status },
          updatedAt: now,
        },
      });

    throw new Error(`SharpTable API returned HTTP ${response.status}.`);
  }

  const rawJson: unknown = await response.json();
  const parsed = sharpTableMenuResponseSchema.safeParse(rawJson);
  if (!parsed.success) {
    throw new Error(`Invalid SharpTable menu payload: ${z.prettifyError(parsed.error)}`);
  }

  const nextEtag = response.headers.get("etag") ?? existingState?.etag ?? null;

  return applySharpTableMenuSnapshot(db, parsed.data, {
    providerKey,
    etag: nextEtag,
    deliveryId: options.deliveryId ?? null,
    trigger: options.trigger,
    actorEmail: options.actorEmail,
    actorId: options.actorId,
    ipHash: options.ipHash,
  });
}
