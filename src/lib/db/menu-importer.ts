import { asc, eq } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { type DietaryTag, parseMenuCsv } from "./csv-parser";
import { normalizeMenuItemName } from "./menu-name-normalizer";
import { auditLogs, menuCategories, menuItems } from "./schema";

export interface MenuImportOptions {
  actorEmail?: string;
}

export interface MenuImportSummary {
  totalRows: number;
  categoriesCreated: number;
  categoriesUpdated: number;
  itemsCreated: number;
  itemsUpdated: number;
}

export interface MenuCategoryWithItems {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  sortOrder: number;
  items: Array<{
    id: number;
    slug: string;
    name: string;
    description: string;
    priceNaira: number;
    dietaryTags: DietaryTag[];
    isAvailable: boolean;
    isFeatured: boolean;
    sortOrder: number;
  }>;
}

/**
 * Idempotently imports a menu CSV string into `menu_categories` and `menu_items`,
 * upserting categories by slug and items by composite category--item slug.
 */
export async function importMenuCsv(
  db: AppDatabase,
  csvText: string,
  options: MenuImportOptions = {},
): Promise<MenuImportSummary> {
  const rows = parseMenuCsv(csvText);

  let categoriesCreated = 0;
  let categoriesUpdated = 0;
  let itemsCreated = 0;
  let itemsUpdated = 0;

  // Determine deterministic category order based on first appearance in CSV
  const categoryOrderMap = new Map<string, { name: string; sortOrder: number }>();
  for (const row of rows) {
    if (!categoryOrderMap.has(row.categorySlug)) {
      categoryOrderMap.set(row.categorySlug, {
        name: row.categoryName,
        sortOrder: (categoryOrderMap.size + 1) * 10,
      });
    }
  }

  const categoryIdBySlug = new Map<string, number>();

  for (const [slug, meta] of categoryOrderMap.entries()) {
    const existing = await db
      .select({ id: menuCategories.id })
      .from(menuCategories)
      .where(eq(menuCategories.slug, slug))
      .limit(1);

    if (existing[0]) {
      await db
        .update(menuCategories)
        .set({
          name: meta.name,
          sortOrder: meta.sortOrder,
          isActive: true,
          updatedAt: new Date(),
        })
        .where(eq(menuCategories.id, existing[0].id));
      categoryIdBySlug.set(slug, existing[0].id);
      categoriesUpdated++;
    } else {
      const inserted = await db
        .insert(menuCategories)
        .values({
          slug,
          name: meta.name,
          sortOrder: meta.sortOrder,
          isActive: true,
        })
        .returning();

      const newId = inserted[0]?.id;
      if (!newId) {
        throw new Error(`Failed to insert menu category "${meta.name}".`);
      }
      categoryIdBySlug.set(slug, newId);
      categoriesCreated++;
    }
  }

  for (const row of rows) {
    const categoryId = categoryIdBySlug.get(row.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category ID for slug "${row.categorySlug}".`);
    }

    const existingItem = await db
      .select({ id: menuItems.id })
      .from(menuItems)
      .where(eq(menuItems.slug, row.itemSlug))
      .limit(1);

    if (existingItem[0]) {
      await db
        .update(menuItems)
        .set({
          categoryId,
          name: row.itemName,
          description: row.description,
          priceNaira: row.priceNaira,
          dietaryTags: row.dietaryTags,
          isAvailable: row.isAvailable,
          isFeatured: row.isFeatured,
          sortOrder: row.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(menuItems.id, existingItem[0].id));
      itemsUpdated++;
    } else {
      await db.insert(menuItems).values({
        slug: row.itemSlug,
        categoryId,
        name: row.itemName,
        description: row.description,
        priceNaira: row.priceNaira,
        dietaryTags: row.dietaryTags,
        isAvailable: row.isAvailable,
        isFeatured: row.isFeatured,
        sortOrder: row.sortOrder,
      });
      itemsCreated++;
    }
  }

  await db.insert(auditLogs).values({
    actorEmail: options.actorEmail ?? "system@brownsugarhotel.com",
    action: "menu.csv_import",
    entityType: "menu",
    entityId: "seed",
    metadata: {
      totalRows: rows.length,
      categoriesCreated,
      categoriesUpdated,
      itemsCreated,
      itemsUpdated,
    },
  });

  return {
    totalRows: rows.length,
    categoriesCreated,
    categoriesUpdated,
    itemsCreated,
    itemsUpdated,
  };
}

/**
 * Fetches all active menu categories ordered by `sortOrder`, populated with their items.
 */
export async function getFullMenu(db: AppDatabase): Promise<MenuCategoryWithItems[]> {
  const categories = await db
    .select()
    .from(menuCategories)
    .where(eq(menuCategories.isActive, true))
    .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));

  const items = await db
    .select()
    .from(menuItems)
    .orderBy(asc(menuItems.sortOrder), asc(menuItems.id));

  return categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    name: cat.name,
    description: cat.description,
    sortOrder: cat.sortOrder,
    items: items
      .filter((item) => item.categoryId === cat.id)
      .map((item) => ({
        id: item.id,
        slug: item.slug,
        name: normalizeMenuItemName(item.name),
        description: item.description,
        priceNaira: item.priceNaira,
        dietaryTags: item.dietaryTags,
        isAvailable: item.isAvailable,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
      })),
  }));
}
