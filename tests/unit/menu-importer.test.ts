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
    expect(summary.itemsCreated).toBe(104);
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
});
