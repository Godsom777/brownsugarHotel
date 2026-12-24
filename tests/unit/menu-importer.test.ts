import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createInMemoryDatabase, type ManagedDatabase } from "@/lib/db/client";
import { getFullMenu, importMenuCsv } from "@/lib/db/menu-importer";
import { runMigrations } from "@/lib/db/migrate";
import { auditLogs } from "@/lib/db/schema";
import { getActiveRooms, seedPlaceholderRooms } from "@/lib/db/seed-rooms";

describe("Phase 1 database migrations, menu CSV importer & room seeder", () => {
  let managed: ManagedDatabase;

  beforeEach(async () => {
    managed = await createInMemoryDatabase();
  });

  afterEach(async () => {
    await managed.close();
  });

  it("applies SQL migrations idempotently", async () => {
    const firstRun = await runMigrations(managed);
    expect(firstRun).toEqual([
      "0000_initial_schema.sql",
      "0001_prestige_3_two_bedroom.sql",
      "0002_prestige_1_one_bedroom.sql",
      "0003_kitchen_menu_updates.sql",
      "0004_sharptable_sync.sql",
      "0005_rename_uha_to_oha_soup.sql",
    ]);

    const secondRun = await runMigrations(managed);
    expect(secondRun).toEqual([]);
  });

  it("imports data/menu-seed.csv into Postgres and writes an audit log", async () => {
    await runMigrations(managed);
    const csvText = readFileSync(join(process.cwd(), "data", "menu-seed.csv"), "utf8");

    const summary = await importMenuCsv(managed.db, csvText, {
      actorEmail: "chef@brownsugarhotel.com",
    });

    expect(summary.categoriesCreated).toBe(9);
    expect(summary.categoriesUpdated).toBe(0);
    expect(summary.itemsCreated).toBe(112);
    expect(summary.itemsUpdated).toBe(0);

    const menu = await getFullMenu(managed.db);
    expect(menu).toHaveLength(9);
    expect(menu[0]?.name).toBe("Drinks");

    const soups = menu.find((c) => c.slug === "soups-and-swallow");
    expect(soups).toBeDefined();
    expect(soups?.items).toHaveLength(9);
    expect(soups?.items[0]?.name).toBe("Egusi");
    expect(soups?.items[0]?.priceNaira).toBe(3500);

    const logs = await managed.db.select().from(auditLogs);
    expect(logs).toHaveLength(1);
    expect(logs[0]?.actorEmail).toBe("chef@brownsugarhotel.com");
    expect(logs[0]?.action).toBe("menu.csv_import");
  });

  it("is idempotent on re-import and updates changed prices in place", async () => {
    await runMigrations(managed);

    const initialCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      'Specials,Barbecue Fish,Charcoal grilled whole fish,"₦20,000",gluten-free,true,10',
    ].join("\n");

    const first = await importMenuCsv(managed.db, initialCsv);
    expect(first.categoriesCreated).toBe(1);
    expect(first.itemsCreated).toBe(1);

    const updatedCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      'Specials,Barbecue Fish,Updated description,"₦22,000",gluten-free|signature,false,10',
    ].join("\n");

    const second = await importMenuCsv(managed.db, updatedCsv);
    expect(second.categoriesCreated).toBe(0);
    expect(second.categoriesUpdated).toBe(1);
    expect(second.itemsCreated).toBe(0);
    expect(second.itemsUpdated).toBe(1);

    const menu = await getFullMenu(managed.db);
    expect(menu).toHaveLength(1);
    expect(menu[0]?.items).toHaveLength(1);
    expect(menu[0]?.items[0]?.priceNaira).toBe(22000);
    expect(menu[0]?.items[0]?.description).toBe("Updated description");
    expect(menu[0]?.items[0]?.isAvailable).toBe(false);
    expect(menu[0]?.items[0]?.isFeatured).toBe(true);
  });

  it("seeds and retrieves the 8 confirmed room categories idempotently", async () => {
    await runMigrations(managed);

    const firstCount = await seedPlaceholderRooms(managed.db);
    expect(firstCount).toBe(8);

    const secondCount = await seedPlaceholderRooms(managed.db);
    expect(secondCount).toBe(8);

    const activeRooms = await getActiveRooms(managed.db);
    expect(activeRooms).toHaveLength(8);
    expect(activeRooms[0]?.slug).toBe("exclusive");
    expect(activeRooms[0]?.ratePerNightNaira).toBe(35000);
    expect(activeRooms[0]?.isPlaceholder).toBe(false);
    expect(activeRooms[7]?.slug).toBe("prestige-3");
    expect(activeRooms[7]?.ratePerNightNaira).toBe(150000);
  });

  it("applies 0003_kitchen_menu_updates.sql cleanly on an already-seeded database", async () => {
    const menuUpdatesSql = readFileSync(
      join(process.cwd(), "drizzle", "0003_kitchen_menu_updates.sql"),
      "utf8",
    );

    await runMigrations(managed);
    await importMenuCsv(
      managed.db,
      [
        "category,name,description,price,dietary_tags,available,sort_order",
        'Drinks,Big Legend,"Chilled full-size Legend Extra Stout.",₦1700,,true,70',
        'Soups and Swallow,Uha Soup,"Classic Imo State oha leaf soup.",₦3500,gluten-free|signature,true,50',
        'Specials,Barbecue Fish,"Whole fish grilled.",₦20000,gluten-free|spicy|signature,true,20',
        'Bread,Round Bread (Large),"Warm large round bakery loaf.",₦600,vegetarian,true,80',
        'Spirits,Shisha,"Aromatic lounge shisha service.",₦5000,,true,10',
        'Cream,Ivory Cream,"Smooth chilled Ivory Cream liqueur.",₦3500,vegetarian|gluten-free,true,10',
        'Proteins,Sharwarma,"Spiced grilled meat wrap.",₦4000,,true,20',
      ].join("\n"),
    );

    await managed.execSql(menuUpdatesSql);

    const menu = await getFullMenu(managed.db);
    const bySlug = new Map(menu.map((cat) => [cat.slug, cat.items]));

    expect(bySlug.get("drinks")?.map((i) => [i.slug, i.name, i.priceNaira])).toEqual([
      ["drinks--small-legend", "Small Legend", 1700],
    ]);
    expect(bySlug.get("soups-and-swallow")?.map((i) => [i.slug, i.name])).toEqual([
      ["soups-and-swallow--oha-soup", "Oha Soup"],
    ]);
    expect(bySlug.get("bread")).toEqual([]);
    expect(bySlug.get("proteins")).toEqual([]);
    expect(bySlug.get("specials")?.map((i) => [i.slug, i.priceNaira])).toEqual([
      ["specials--barbecue-fish", 20000],
      ["specials--shisha", 5000],
      ["specials--bbq-fish-and-noodles", 25000],
    ]);
    expect(bySlug.get("spirits")?.map((i) => i.slug)).toEqual([
      "spirits--smirnoff-vodka-no-21-red-1l",
      "spirits--ciroc-vodka-1l",
      "spirits--gordon-s-london-dry-gin-70cl",
      "spirits--gordon-s-moringa-citrus-blend-gin-75cl",
      "spirits--sierra-tequila-blanco-70cl",
      "spirits--don-julio-tequila-blanco-75cl",
      "spirits--bacardi-carta-blanca-white-rum-75cl",
      "spirits--seaman-s-aromatic-schnapps-75cl",
    ]);
    expect(bySlug.get("cream")?.map((i) => [i.slug, i.priceNaira])).toEqual([
      ["cream--ivory-cream", 3500],
      ["cream--big-amarula", 15000],
      ["cream--small-amarula", 5000],
    ]);
  });

  it("applies 0005_rename_uha_to_oha_soup.sql to rename legacy POS-synced Uha Soup rows", async () => {
    const renameSql = readFileSync(
      join(process.cwd(), "drizzle", "0005_rename_uha_to_oha_soup.sql"),
      "utf8",
    );

    await runMigrations(managed);
    await managed.execSql(`
      INSERT INTO "menu_categories" ("slug", "name", "sort_order", "is_active")
      VALUES ('soups-and-swallow', 'Soups and Swallow', 10, true);

      INSERT INTO "menu_items" ("slug", "category_id", "name", "description", "price_naira", "dietary_tags", "is_available", "is_featured", "sort_order")
      SELECT 'soups-and-swallow--uha-soup', id, 'Uha Soup', 'Traditional soup.', 3500, '[]'::jsonb, true, false, 10
      FROM "menu_categories" WHERE "slug" = 'soups-and-swallow';
    `);

    await managed.execSql(renameSql);

    const menu = await getFullMenu(managed.db);
    expect(menu[0]?.items.map((i) => [i.slug, i.name])).toEqual([
      ["soups-and-swallow--oha-soup", "Oha Soup"],
    ]);
  });
});
