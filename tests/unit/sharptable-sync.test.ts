import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createInMemoryDatabase, type ManagedDatabase } from "@/lib/db/client";
import { getFullMenu, importMenuCsv } from "@/lib/db/menu-importer";
import { runMigrations } from "@/lib/db/migrate";
import { auditLogs, integrationSyncState } from "@/lib/db/schema";
import {
  computeSharpTableSignature,
  syncSharpTableMenu,
  verifySharpTableWebhook,
} from "@/lib/integrations/sharptable";

describe("SharpTable webhook verification and menu sync", () => {
  const secret = "whsec_test_secret_for_sharptable_hmac_verification";
  const nowIso = "2026-12-18T15:30:00.000Z";
  const nowMs = Date.parse(nowIso);

  it("verifies valid SharpTable HMAC-SHA256 webhooks and rejects invalid or replayed requests", () => {
    const body = JSON.stringify({
      event: "menu.updated",
      tenant: "bs1",
      branch: "bse",
      timestamp: nowIso,
    });
    const sig = computeSharpTableSignature(body, secret);

    const valid = verifySharpTableWebhook({
      rawBody: body,
      signatureHeader: sig,
      eventHeader: "menu.updated",
      deliveryHeader: "deliv-123",
      timestampHeader: nowIso,
      secret,
      expectedTenant: "bs1",
      expectedBranch: "bse",
      nowMs,
    });
    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.deliveryId).toBe("deliv-123");
      expect(valid.payload.event).toBe("menu.updated");
    }

    const tampered = verifySharpTableWebhook({
      rawBody: body.replace("bse", "bsx"),
      signatureHeader: sig,
      eventHeader: "menu.updated",
      deliveryHeader: "deliv-123",
      timestampHeader: nowIso,
      secret,
      expectedTenant: "bs1",
      expectedBranch: "bse",
      nowMs,
    });
    expect(tampered.ok).toBe(false);
    if (!tampered.ok) expect(tampered.status).toBe(401);

    const stale = verifySharpTableWebhook({
      rawBody: body,
      signatureHeader: sig,
      eventHeader: "menu.updated",
      deliveryHeader: "deliv-123",
      timestampHeader: "2026-12-18T15:10:00.000Z",
      secret,
      expectedTenant: "bs1",
      expectedBranch: "bse",
      nowMs,
    });
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.status).toBe(401);

    const wrongBranchBody = JSON.stringify({
      event: "menu.updated",
      tenant: "bs1",
      branch: "other-branch",
    });
    const wrongBranch = verifySharpTableWebhook({
      rawBody: wrongBranchBody,
      signatureHeader: computeSharpTableSignature(wrongBranchBody, secret),
      eventHeader: "menu.updated",
      deliveryHeader: "deliv-456",
      timestampHeader: nowIso,
      secret,
      expectedTenant: "bs1",
      expectedBranch: "bse",
      nowMs,
    });
    expect(wrongBranch.ok).toBe(false);
    if (!wrongBranch.ok) expect(wrongBranch.status).toBe(400);
  });

  describe("PostgreSQL reconciliation with ETag caching", () => {
    let managed: ManagedDatabase;

    beforeEach(async () => {
      managed = await createInMemoryDatabase();
      await runMigrations(managed);
    });

    afterEach(async () => {
      await managed.close();
    });

    it("syncs prices, stock status, renames, additions, removals, and respects 304 Not Modified", async () => {
      // Seed initial menu rows before linking SharpTable external IDs
      await importMenuCsv(
        managed.db,
        [
          "category,name,description,price,dietary_tags,available,sort_order",
          'Soups and Swallow,Oha Soup,"Classic Imo State oha leaf soup.",₦3500,gluten-free|signature,true,10',
          'Soups and Swallow,Removed Soup,"Old item not in SharpTable.",₦3000,,true,20',
          'Drinks,Small Legend,"Chilled small bottle of Legend Extra Stout.",₦1700,,true,10',
        ].join("\n"),
      );

      const seenRequests: Array<{ auth: string | null; ifNoneMatch: string | null }> = [];
      let callCount = 0;

      const mockFetch: typeof fetch = async (_input, init) => {
        callCount++;
        const headers = new Headers(init?.headers);
        seenRequests.push({
          auth: headers.get("authorization"),
          ifNoneMatch: headers.get("if-none-match"),
        });

        if (callCount === 1) {
          return new Response(
            JSON.stringify({
              tenant: { id: "uuid-tenant", slug: "bs1", name: "Brown Sugar Hotels & Apartments" },
              branch: { id: "uuid-branch", slug: "bse", name: "Main Branch", currency: "NGN" },
              updated_at: "2026-12-18T16:00:00.000Z",
              categories: [
                {
                  id: "cat-soups",
                  name: "Soups and Swallow",
                  slug: "soups-and-swallow",
                  description: null,
                  sort_order: 0,
                  is_active: true,
                  updated_at: "2026-12-18T15:30:00.000Z",
                },
                {
                  id: "cat-drinks",
                  name: "Drinks",
                  slug: "drinks",
                  description: null,
                  sort_order: 1,
                  is_active: true,
                  updated_at: "2026-12-18T15:30:00.000Z",
                },
              ],
              items: [
                {
                  id: "item-oha",
                  category_id: "cat-soups",
                  category_name: "Soups and Swallow",
                  name: "Oha Soup",
                  description: "",
                  price: 4500,
                  currency: "NGN",
                  is_available: true,
                  in_stock: true,
                  image_url: "https://example.com/oha.jpg",
                  sort_order: 0,
                  updated_at: "2026-12-18T16:00:00.000Z",
                },
                {
                  id: "item-legend",
                  category_id: "cat-drinks",
                  category_name: "Drinks",
                  name: "Small Legend",
                  description: "Updated SharpTable copy.",
                  price: 2000,
                  currency: "NGN",
                  is_available: true,
                  in_stock: false,
                  image_url: null,
                  sort_order: 0,
                  updated_at: "2026-12-18T16:00:00.000Z",
                },
                {
                  id: "item-new-fish",
                  category_id: "cat-soups",
                  category_name: "Soups and Swallow",
                  name: "Catfish Pepper Soup",
                  description: "Fresh spiced catfish broth.",
                  price: 8500,
                  currency: "NGN",
                  is_available: true,
                  in_stock: true,
                  image_url: null,
                  sort_order: 1,
                  updated_at: "2026-12-18T16:00:00.000Z",
                },
              ],
            }),
            {
              status: 200,
              headers: {
                "content-type": "application/json",
                etag: '"menu-v1"',
              },
            },
          );
        }

        if (callCount === 2) {
          return new Response(null, { status: 304 });
        }

        // 3rd call: rename existing SharpTable item by external ID and restore stock
        return new Response(
          JSON.stringify({
            categories: [
              {
                id: "cat-soups",
                name: "Soups and Swallow",
                slug: "soups-and-swallow",
                sort_order: 10,
                is_active: true,
              },
              {
                id: "cat-drinks",
                name: "Drinks",
                slug: "drinks",
                sort_order: 20,
                is_active: true,
              },
            ],
            items: [
              {
                id: "item-oha",
                category_id: "cat-soups",
                name: "Oha Soup Special",
                price: 5000,
                is_available: true,
                in_stock: true,
                sort_order: 10,
              },
              {
                id: "item-legend",
                category_id: "cat-drinks",
                name: "Small Legend",
                price: 2000,
                is_available: true,
                in_stock: true,
                sort_order: 10,
              },
            ],
          }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              etag: '"menu-v2"',
            },
          },
        );
      };

      // Sync #1: links pre-seeded items, updates prices/stock, removes stale item, adds new item
      const first = await syncSharpTableMenu(managed.db, {
        apiUrl: "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
        apiKey: "st_live_test_key",
        tenant: "bs1",
        branch: "bse",
        trigger: "webhook",
        deliveryId: "deliv-1",
        fetchImpl: mockFetch,
      });

      expect(first.status).toBe("synced");
      expect(first.etag).toBe('"menu-v1"');
      expect(first.itemsUpdated).toBe(2);
      expect(first.itemsCreated).toBe(1);
      expect(first.itemsRemoved).toBe(1);
      expect(seenRequests[0]).toEqual({
        auth: "Bearer st_live_test_key",
        ifNoneMatch: null,
      });

      const menuAfterFirst = await getFullMenu(managed.db);
      const soupsAfterFirst = menuAfterFirst.find((c) => c.slug === "soups-and-swallow");
      const oha = soupsAfterFirst?.items.find((i) => i.name === "Oha Soup");
      expect(oha?.priceNaira).toBe(4500);
      // Preserves curated description & dietary tags when SharpTable description is blank
      expect(oha?.description).toBe("Classic Imo State oha leaf soup.");
      expect(oha?.dietaryTags).toEqual(["gluten-free", "signature"]);
      expect(soupsAfterFirst?.items.find((i) => i.name === "Removed Soup")).toBeUndefined();
      expect(soupsAfterFirst?.items.find((i) => i.name === "Catfish Pepper Soup")?.priceNaira).toBe(
        8500,
      );

      const drinksAfterFirst = menuAfterFirst.find((c) => c.slug === "drinks");
      const legend = drinksAfterFirst?.items.find((i) => i.name === "Small Legend");
      expect(legend?.priceNaira).toBe(2000);
      expect(legend?.isAvailable).toBe(false); // in_stock: false marks item unavailable

      // Sync #2: sends stored ETag via If-None-Match and handles 304 cleanly
      const second = await syncSharpTableMenu(managed.db, {
        apiUrl: "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
        apiKey: "st_live_test_key",
        tenant: "bs1",
        branch: "bse",
        trigger: "scheduled",
        fetchImpl: mockFetch,
      });

      expect(second.status).toBe("not_modified");
      expect(seenRequests[1]?.ifNoneMatch).toBe('"menu-v1"');

      // Sync #3: renames Oha Soup in place via external_id and restores Small Legend stock
      const third = await syncSharpTableMenu(managed.db, {
        apiUrl: "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
        apiKey: "st_live_test_key",
        tenant: "bs1",
        branch: "bse",
        trigger: "webhook",
        deliveryId: "deliv-3",
        fetchImpl: mockFetch,
      });

      expect(third.status).toBe("synced");
      expect(third.itemsUpdated).toBe(2);
      expect(third.itemsRemoved).toBe(1);

      const menuAfterThird = await getFullMenu(managed.db);
      const renamedOha = menuAfterThird
        .find((c) => c.slug === "soups-and-swallow")
        ?.items.find((i) => i.name === "Oha Soup Special");
      expect(renamedOha?.priceNaira).toBe(5000);
      expect(renamedOha?.dietaryTags).toEqual(["gluten-free", "signature"]);
      expect(
        menuAfterThird
          .find((c) => c.slug === "drinks")
          ?.items.find((i) => i.name === "Small Legend")?.isAvailable,
      ).toBe(true);

      const syncStates = await managed.db.select().from(integrationSyncState);
      expect(syncStates).toHaveLength(1);
      expect(syncStates[0]?.etag).toBe('"menu-v2"');

      const syncLogs = (await managed.db.select().from(auditLogs)).filter(
        (l) => l.action === "menu.sharptable_sync",
      );
      expect(syncLogs).toHaveLength(2);
    });

    it("refuses to wipe the menu if SharpTable returns an empty payload", async () => {
      await importMenuCsv(
        managed.db,
        [
          "category,name,description,price,dietary_tags,available,sort_order",
          'Drinks,Small Legend,"Chilled stout.",₦1700,,true,10',
        ].join("\n"),
      );

      const emptyFetch: typeof fetch = async () =>
        new Response(JSON.stringify({ categories: [], items: [] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });

      await expect(
        syncSharpTableMenu(managed.db, {
          apiUrl: "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
          apiKey: "st_live_test_key",
          tenant: "bs1",
          branch: "bse",
          trigger: "scheduled",
          fetchImpl: emptyFetch,
        }),
      ).rejects.toThrow(/empty SharpTable menu payload/i);

      const menu = await getFullMenu(managed.db);
      expect(menu[0]?.items).toHaveLength(1);
    });

    it('normalizes "Uha Soup" from SharpTable POS payloads to "Oha Soup"', async () => {
      const uhaFetch: typeof fetch = async () =>
        new Response(
          JSON.stringify({
            categories: [
              {
                id: "cat-soups",
                name: "Soups and Swallow",
                slug: "soups-and-swallow",
                sort_order: 10,
                is_active: true,
              },
            ],
            items: [
              {
                id: "item-uha",
                category_id: "cat-soups",
                name: "Uha Soup",
                description: "Classic Imo State oha leaf soup.",
                price: 3500,
                is_available: true,
                in_stock: true,
                sort_order: 50,
              },
            ],
          }),
          {
            status: 200,
            headers: { "content-type": "application/json", etag: '"uha-v1"' },
          },
        );

      const summary = await syncSharpTableMenu(managed.db, {
        apiUrl: "https://app.sharptable.com.ng/api/v1/bs1/bse/menu",
        apiKey: "st_live_test_key",
        tenant: "bs1",
        branch: "bse",
        trigger: "admin",
        fetchImpl: uhaFetch,
      });

      expect(summary.status).toBe("synced");
      const menu = await getFullMenu(managed.db);
      expect(menu[0]?.items[0]?.name).toBe("Oha Soup");
      expect(menu[0]?.items[0]?.slug).toBe("soups-and-swallow--oha-soup");
    });
  });
});
