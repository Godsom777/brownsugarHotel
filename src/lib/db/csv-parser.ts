import { z } from "zod";
import { normalizeMenuItemName } from "./menu-name-normalizer";

export const ALLOWED_DIETARY_TAGS = [
  "vegetarian",
  "vegan",
  "gluten-free",
  "dairy-free",
  "spicy",
  "contains-nuts",
  "halal",
  "signature",
] as const;

export type DietaryTag = (typeof ALLOWED_DIETARY_TAGS)[number];

const ALLOWED_TAG_SET = new Set<string>(ALLOWED_DIETARY_TAGS);

export interface ParsedMenuCsvRow {
  rowNumber: number;
  categoryName: string;
  categorySlug: string;
  itemName: string;
  itemSlug: string;
  description: string;
  priceNaira: number;
  dietaryTags: DietaryTag[];
  isAvailable: boolean;
  isFeatured: boolean;
  sortOrder: number;
}

/**
 * Generates a URL-safe deterministic slug from a human title.
 */
export function slugify(input: string): string {
  const normalized = input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!normalized) {
    throw new Error(`Cannot generate slug from empty/invalid string: "${input}"`);
  }
  return normalized;
}

/**
 * Parses a price string ("14500", "₦14,500", "NGN 14,500.00") into a positive integer Naira value.
 * Rejects negative, zero, non-numeric, or fractional kobo amounts that do not round cleanly.
 */
export function parseNairaPrice(rawPrice: string, rowNumber?: number): number {
  const prefix = rowNumber ? `Row ${rowNumber}: ` : "";
  const cleaned = rawPrice
    .trim()
    .replace(/^(?:₦|NGN)\s*/i, "")
    .replace(/,/g, "")
    .trim();

  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`${prefix}Invalid Naira price "${rawPrice}". Expected positive integer Naira.`);
  }

  const numeric = Number(cleaned);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new Error(`${prefix}Price must be greater than ₦0 (received "${rawPrice}").`);
  }

  if (!Number.isInteger(numeric)) {
    throw new Error(
      `${prefix}Fractional Naira price "${rawPrice}" is not permitted on menu sheets; use whole Naira integers.`,
    );
  }

  if (numeric > 50_000_000) {
    throw new Error(`${prefix}Price "${rawPrice}" exceeds maximum sanity threshold.`);
  }

  return numeric;
}

/**
 * RFC-4180 compliant CSV tokenizer supporting quoted fields, escaped quotes (""), and CRLF/LF newlines.
 */
export function tokenizeCsv(csvText: string): string[][] {
  const cleanedText = csvText.replace(/^\uFEFF/, ""); // Strip UTF-8 BOM if present
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  for (let i = 0; i < cleanedText.length; i++) {
    const char = cleanedText[i];
    const nextChar = cleanedText[i + 1];

    if (inQuotes) {
      if (char === '"') {
        if (nextChar === '"') {
          currentField += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += char;
      }
      continue;
    }

    if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (char === "\r" && nextChar === "\n") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
      i++;
    } else if (char === "\n" || char === "\r") {
      currentRow.push(currentField);
      rows.push(currentRow);
      currentRow = [];
      currentField = "";
    } else {
      currentField += char;
    }
  }

  if (inQuotes) {
    throw new Error("Malformed CSV: unclosed double quote detected.");
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((row) => !(row.length === 1 && row[0]?.trim() === ""));
}

const rawRowSchema = z.object({
  category: z.string().trim().min(2, "Category name must be at least 2 characters"),
  name: z.string().trim().min(2, "Dish name must be at least 2 characters"),
  description: z.string().trim().max(400, "Description must be 400 characters or fewer"),
  price: z.string().trim().min(1, "Price is required"),
  dietary_tags: z.string().trim().optional().default(""),
  available: z.string().trim().optional().default("true"),
  sort_order: z.string().trim().optional().default("0"),
});

const REQUIRED_HEADERS = ["category", "name", "description", "price"] as const;

export function parseMenuCsv(csvText: string): ParsedMenuCsvRow[] {
  const rows = tokenizeCsv(csvText);
  if (rows.length < 2) {
    throw new Error("Menu CSV must contain a header row and at least one item row.");
  }

  const headerRow = rows[0];
  if (!headerRow) {
    throw new Error("Menu CSV is missing its header row.");
  }

  const headers = headerRow.map((h) => h.trim().toLowerCase());
  for (const required of REQUIRED_HEADERS) {
    if (!headers.includes(required)) {
      throw new Error(`Menu CSV missing required column header: "${required}".`);
    }
  }

  const parsedRows: ParsedMenuCsvRow[] = [];
  const seenItemSlugs = new Set<string>();

  for (let i = 1; i < rows.length; i++) {
    const rowNumber = i + 1;
    const rawCells = rows[i];
    if (!rawCells) continue;

    if (rawCells.length !== headers.length) {
      throw new Error(
        `Row ${rowNumber}: Expected ${headers.length} columns but found ${rawCells.length}.`,
      );
    }

    const record: Record<string, string> = {};
    for (let col = 0; col < headers.length; col++) {
      const key = headers[col];
      if (key) {
        record[key] = rawCells[col] ?? "";
      }
    }

    const validated = rawRowSchema.safeParse(record);
    if (!validated.success) {
      const msg = validated.error.issues.map((iss) => iss.message).join("; ");
      throw new Error(`Row ${rowNumber}: ${msg}`);
    }

    const data = validated.data;
    const normalizedItemName = normalizeMenuItemName(data.name);
    const priceNaira = parseNairaPrice(data.price, rowNumber);
    const categorySlug = slugify(data.category);
    const itemSlug = `${categorySlug}--${slugify(normalizedItemName)}`;

    if (seenItemSlugs.has(itemSlug)) {
      throw new Error(
        `Row ${rowNumber}: Duplicate menu item "${normalizedItemName}" within category "${data.category}".`,
      );
    }
    seenItemSlugs.add(itemSlug);

    // Parse pipe- or semicolon-delimited dietary tags
    const rawTags = data.dietary_tags
      ? data.dietary_tags
          .split(/[|;]/)
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean)
      : [];

    const dietaryTags: DietaryTag[] = [];
    for (const tag of rawTags) {
      if (!ALLOWED_TAG_SET.has(tag)) {
        throw new Error(
          `Row ${rowNumber}: Unsupported dietary tag "${tag}". Allowed: ${ALLOWED_DIETARY_TAGS.join(", ")}.`,
        );
      }
      if (!dietaryTags.includes(tag as DietaryTag)) {
        dietaryTags.push(tag as DietaryTag);
      }
    }

    const availNormalized = data.available.toLowerCase();
    if (!["true", "false", "1", "0", "yes", "no", ""].includes(availNormalized)) {
      throw new Error(
        `Row ${rowNumber}: Invalid available flag "${data.available}". Expected true/false.`,
      );
    }
    const isAvailable = !["false", "0", "no"].includes(availNormalized);

    const sortOrder = data.sort_order === "" ? i * 10 : Number(data.sort_order);
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      throw new Error(
        `Row ${rowNumber}: Invalid sort_order "${data.sort_order}". Expected non-negative integer.`,
      );
    }

    parsedRows.push({
      rowNumber,
      categoryName: data.category,
      categorySlug,
      itemName: normalizedItemName,
      itemSlug,
      description: data.description,
      priceNaira,
      dietaryTags,
      isAvailable,
      isFeatured: dietaryTags.includes("signature"),
      sortOrder,
    });
  }

  return parsedRows;
}
