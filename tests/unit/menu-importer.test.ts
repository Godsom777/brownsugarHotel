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
    expect(firstRun).toEqual(["0000_initial_schema.sql"]);

    const secondRun = await runMigrations(managed);
    expect(secondRun).toEqual([]);
  });

  it("imports data/menu-seed.csv into Postgres and writes an audit log", async () => {
    await runMigrations(managed);
    const csvText = readFileSync(join(process.cwd(), "data", "menu-seed.csv"), "utf8");

    const summary = await importMenuCsv(managed.db, csvText, {
      actorEmail: "chef@brownsugarhotel.com",
    });

    expect(summary.categoriesCreated).toBe(6);
    expect(summary.categoriesUpdated).toBe(0);
    expect(summary.itemsCreated).toBe(17);
    expect(summary.itemsUpdated).toBe(0);

    const menu = await getFullMenu(managed.db);
    expect(menu).toHaveLength(6);
    expect(menu[0]?.name).toBe("Morning Table");

    const easternClassics = menu.find((c) => c.slug === "owerri-eastern-classics");
    expect(easternClassics).toBeDefined();
    expect(easternClassics?.items).toHaveLength(3);
    expect(easternClassics?.items[0]?.name).toBe("Ofe Owerri Royal Bowl");
    expect(easternClassics?.items[0]?.priceNaira).toBe(24000);

    const logs = await managed.db.select().from(auditLogs);
    expect(logs).toHaveLength(1);
    expect(logs[0]?.actorEmail).toBe("chef@brownsugarhotel.com");
    expect(logs[0]?.action).toBe("menu.csv_import");
  });

  it("is idempotent on re-import and updates changed prices in place", async () => {
    await runMigrations(managed);

    const initialCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      'Morning Table,Akamu & Brioche,Warm pap and brioche,"₦8,500",vegetarian,true,10',
    ].join("\n");

    const first = await importMenuCsv(managed.db, initialCsv);
    expect(first.categoriesCreated).toBe(1);
    expect(first.itemsCreated).toBe(1);

    const updatedCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      'Morning Table,Akamu & Brioche,Updated description,"₦9,500",vegetarian|signature,false,10',
    ].join("\n");

    const second = await importMenuCsv(managed.db, updatedCsv);
    expect(second.categoriesCreated).toBe(0);
    expect(second.categoriesUpdated).toBe(1);
    expect(second.itemsCreated).toBe(0);
    expect(second.itemsUpdated).toBe(1);

    const menu = await getFullMenu(managed.db);
    expect(menu).toHaveLength(1);
    expect(menu[0]?.items).toHaveLength(1);
    expect(menu[0]?.items[0]?.priceNaira).toBe(9500);
    expect(menu[0]?.items[0]?.description).toBe("Updated description");
    expect(menu[0]?.items[0]?.isAvailable).toBe(false);
    expect(menu[0]?.items[0]?.isFeatured).toBe(true);
  });

  it("seeds and retrieves the 4 marked placeholder room tiers idempotently", async () => {
    await runMigrations(managed);

    const firstCount = await seedPlaceholderRooms(managed.db);
    expect(firstCount).toBe(4);

    const secondCount = await seedPlaceholderRooms(managed.db);
    expect(secondCount).toBe(4);

    const activeRooms = await getActiveRooms(managed.db);
    expect(activeRooms).toHaveLength(4);
    expect(activeRooms[0]?.slug).toBe("courtyard-classic");
    expect(activeRooms[0]?.isPlaceholder).toBe(true);
    expect(activeRooms[3]?.slug).toBe("brown-sugar-suite");
    expect(activeRooms[3]?.ratePerNightNaira).toBe(210000);
  });
});
