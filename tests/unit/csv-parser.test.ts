import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseMenuCsv, parseNairaPrice, slugify, tokenizeCsv } from "@/lib/db/csv-parser";

describe("menu CSV parser & Naira price normalization", () => {
  it("normalizes formatted ₦ prices and rejects invalid amounts", () => {
    expect(parseNairaPrice("14500")).toBe(14500);
    expect(parseNairaPrice("₦14,500")).toBe(14500);
    expect(parseNairaPrice("NGN 24,000.00")).toBe(24000);

    expect(() => parseNairaPrice("0")).toThrow(/greater than ₦0/);
    expect(() => parseNairaPrice("-5000")).toThrow(/Invalid Naira price/);
    expect(() => parseNairaPrice("₦14,500.50")).toThrow(/Fractional Naira price/);
    expect(() => parseNairaPrice("free")).toThrow(/Invalid Naira price/);
  });

  it("creates deterministic URL-safe slugs", () => {
    expect(slugify("Owerri & Eastern Classics")).toBe("owerri-eastern-classics");
    expect(slugify("Suya-Spiced Lamb Skewers")).toBe("suya-spiced-lamb-skewers");
    expect(() => slugify("   ")).toThrow(/Cannot generate slug/);
  });

  it("tokenizes RFC-4180 CSV with embedded commas and escaped quotes", () => {
    const validQuoted = `category,name,description,price\r\n"Small Plates",Suya,"Spiced, ""charcoal"" grilled","₦16,500"`;
    const rows = tokenizeCsv(validQuoted);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toEqual(["Small Plates", "Suya", 'Spiced, "charcoal" grilled', "₦16,500"]);
  });

  it("parses the production seed CSV without errors", () => {
    const seedCsv = readFileSync(join(process.cwd(), "data", "menu-seed.csv"), "utf8");
    const items = parseMenuCsv(seedCsv);

    expect(items).toHaveLength(112);
    const platter = items.find((item) => item.itemName === "Brown Sugar Platter (for 3–5)");
    expect(platter).toBeDefined();
    expect(platter?.priceNaira).toBe(80000);
    expect(platter?.categorySlug).toBe("specials");
    expect(platter?.dietaryTags).toContain("signature");
    expect(platter?.isFeatured).toBe(true);

    const ogbono = items.find((item) => item.itemName === "Ogbọnọ Soup");
    expect(ogbono).toBeDefined();
    expect(ogbono?.priceNaira).toBe(3500);
    expect(ogbono?.categorySlug).toBe("soups-and-swallow");

    expect(items.find((item) => item.itemSlug === "soups-and-swallow--oha-soup")?.itemName).toBe(
      "Oha Soup",
    );
    expect(items.find((item) => item.itemSlug === "soups-and-swallow--uha-soup")).toBeUndefined();
    expect(items.find((item) => item.itemSlug === "bread--round-bread-large")).toBeUndefined();
    expect(items.find((item) => item.itemSlug === "proteins--sharwarma")).toBeUndefined();
    expect(items.find((item) => item.itemSlug === "spirits--shisha")).toBeUndefined();
    expect(items.find((item) => item.itemSlug === "specials--shisha")?.priceNaira).toBe(5000);
    expect(
      items.find((item) => item.itemSlug === "specials--bbq-fish-and-noodles")?.priceNaira,
    ).toBe(25000);
    expect(items.find((item) => item.itemSlug === "drinks--small-legend")?.priceNaira).toBe(1700);
    expect(items.find((item) => item.itemSlug === "drinks--big-legend")).toBeUndefined();
    expect(items.find((item) => item.itemSlug === "cream--big-amarula")?.priceNaira).toBe(15000);
    expect(items.find((item) => item.itemSlug === "cream--small-amarula")?.priceNaira).toBe(5000);
    expect(
      items.find((item) => item.itemSlug === "spirits--don-julio-tequila-blanco-75cl")?.priceNaira,
    ).toBe(135000);
    expect(
      items.find((item) => item.categorySlug === "spirits" && item.itemName.includes("Orijin")),
    ).toBeUndefined();
  });

  it("rejects duplicate items within the same category and unknown dietary tags", () => {
    const duplicateCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      "Mains,Grilled Fish,Fresh catch,15000,gluten-free,true,10",
      "Mains,Grilled Fish,Duplicate entry,16000,gluten-free,true,20",
    ].join("\n");

    expect(() => parseMenuCsv(duplicateCsv)).toThrow(/Row 3: Duplicate menu item/);

    const badTagCsv = [
      "category,name,description,price,dietary_tags,available,sort_order",
      "Mains,Grilled Fish,Fresh catch,15000,keto-ultra,true,10",
    ].join("\n");

    expect(() => parseMenuCsv(badTagCsv)).toThrow(/Row 2: Unsupported dietary tag "keto-ultra"/);
  });
});
