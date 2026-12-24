import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MOTION_DURATION } from "@/components/motion/tokens";
import { normalizeMenuItemName } from "@/lib/db/menu-name-normalizer";
import { CHRISTMAS_MERRY_BOOSTER_MENU } from "@/lib/seasonal/christmas-menu";
import { cn, formatNaira } from "@/lib/utils/format";

function extractCssToken(css: string, tokenName: string): string {
  const regex = new RegExp(`${tokenName}:\\s*(#[0-9a-fA-F]{6})`, "i");
  const match = css.match(regex);
  if (!match?.[1]) {
    throw new Error(`Missing CSS hex token ${tokenName} in src/styles/tokens.css`);
  }
  return match[1];
}

function relativeLuminance(hex: string): number {
  const cleaned = hex.replace("#", "");
  const r = parseInt(cleaned.slice(0, 2), 16) / 255;
  const g = parseInt(cleaned.slice(2, 4), 16) / 255;
  const b = parseInt(cleaned.slice(4, 6), 16) / 255;

  const toLinear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Phase 2 design tokens, WCAG 2.2 AA contrast & formatting utilities", () => {
  it("formats Naira amounts cleanly with thousand separators", () => {
    expect(formatNaira(8500)).toBe("₦8,500");
    expect(formatNaira(24000)).toBe("₦24,000");
    expect(formatNaira(210000)).toBe("₦210,000");
    expect(formatNaira(0)).toBe("₦0");
    expect(() => formatNaira(-100)).toThrow(/Invalid Naira amount/);
  });

  it("concatenates class names safely via cn()", () => {
    expect(cn("a", false, null, undefined, "b")).toBe("a b");
  });

  it("enforces WCAG 2.2 AA (>= 4.5:1) contrast on all text & accent token pairings", () => {
    const tokensCss = readFileSync(join(process.cwd(), "src", "styles", "tokens.css"), "utf8");

    const cream = extractCssToken(tokensCss, "--color-bg-canvas");
    const paper = extractCssToken(tokensCss, "--color-bg-paper");
    const subtle = extractCssToken(tokensCss, "--color-bg-subtle");
    const espresso = extractCssToken(tokensCss, "--color-bg-espresso");
    const molasses = extractCssToken(tokensCss, "--color-bg-molasses");

    const inkPrimary = extractCssToken(tokensCss, "--color-ink-primary");
    const inkSecondary = extractCssToken(tokensCss, "--color-ink-secondary");
    const accentPrimary = extractCssToken(tokensCss, "--color-accent-primary");
    const accentHover = extractCssToken(tokensCss, "--color-accent-hover");
    const inkOnDark = extractCssToken(tokensCss, "--color-ink-on-dark");
    const inkMutedOnDark = extractCssToken(tokensCss, "--color-ink-muted-on-dark");
    const accentOnDark = extractCssToken(tokensCss, "--color-accent-on-dark");

    const sage = extractCssToken(tokensCss, "--color-status-sage");
    const ochre = extractCssToken(tokensCss, "--color-status-ochre");
    const claret = extractCssToken(tokensCss, "--color-status-claret");

    const festivePine = extractCssToken(tokensCss, "--color-festive-pine");
    const festivePineHover = extractCssToken(tokensCss, "--color-festive-pine-hover");
    const festivePineBg = extractCssToken(tokensCss, "--color-festive-pine-bg");
    const festiveCrimson = extractCssToken(tokensCss, "--color-festive-crimson");
    const festiveCrimsonBg = extractCssToken(tokensCss, "--color-festive-crimson-bg");
    const festiveGold = extractCssToken(tokensCss, "--color-festive-gold");
    const festiveGoldOnDark = extractCssToken(tokensCss, "--color-festive-gold-on-dark");
    const festivePineOnDark = extractCssToken(tokensCss, "--color-festive-pine-on-dark");

    // Light polarity text & accents
    expect(contrastRatio(inkPrimary, cream)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(inkPrimary, subtle)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(inkSecondary, cream)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(inkSecondary, subtle)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(accentPrimary, cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(accentPrimary, subtle)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(paper, accentPrimary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(paper, accentHover)).toBeGreaterThanOrEqual(7);

    // Dark polarity text & accents
    expect(contrastRatio(inkOnDark, espresso)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(inkMutedOnDark, espresso)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(accentOnDark, espresso)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(accentOnDark, molasses)).toBeGreaterThanOrEqual(4.5);

    // Semantic statuses on Warm Cream
    expect(contrastRatio(sage, cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(ochre, cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(claret, cream)).toBeGreaterThanOrEqual(4.5);

    // Festive seasonal tokens (WCAG 2.2 AA+)
    expect(contrastRatio(festivePine, cream)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(festivePine, paper)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(festivePine, festivePineBg)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(paper, festivePine)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(paper, festivePineHover)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(festiveCrimson, cream)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(festiveCrimson, festiveCrimsonBg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(festiveGold, cream)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(festiveGoldOnDark, espresso)).toBeGreaterThanOrEqual(7);
    expect(contrastRatio(festivePineOnDark, espresso)).toBeGreaterThanOrEqual(7);
  });

  it("includes all 10 Christmas Merry Booster dishes with valid prices and normalizes Uha Soup to Oha Soup", () => {
    expect(CHRISTMAS_MERRY_BOOSTER_MENU).toHaveLength(10);
    expect(CHRISTMAS_MERRY_BOOSTER_MENU.map((item) => item.priceNaira)).toEqual([
      10000, 20000, 10000, 13000, 90000, 15000, 12000, 40000, 12000, 12000,
    ]);
    expect(new Set(CHRISTMAS_MERRY_BOOSTER_MENU.map((item) => item.slug)).size).toBe(10);

    expect(normalizeMenuItemName("Uha Soup")).toBe("Oha Soup");
    expect(normalizeMenuItemName("uha  soup")).toBe("Oha Soup");
    expect(normalizeMenuItemName("Uha Soup Special")).toBe("Oha Soup Special");
    expect(normalizeMenuItemName("Uha")).toBe("Oha Soup");
    expect(normalizeMenuItemName("Oha Soup")).toBe("Oha Soup");
    expect(normalizeMenuItemName("Egusi")).toBe("Egusi");
  });

  it("keeps all UI motion durations strictly within 200ms–600ms", () => {
    for (const [key, seconds] of Object.entries(MOTION_DURATION)) {
      expect(seconds, `MOTION_DURATION.${key}`).toBeGreaterThanOrEqual(0.2);
      expect(seconds, `MOTION_DURATION.${key}`).toBeLessThanOrEqual(0.6);
    }
  });
});
