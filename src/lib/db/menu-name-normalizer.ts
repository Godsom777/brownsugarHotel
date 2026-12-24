/**
 * Normalizes known legacy spelling variants on menu items so seed imports,
 * SharpTable POS syncs, and public views always display the canonical dish name.
 */
export function normalizeMenuItemName(name: string): string {
  const normalized = name.replace(/\buha\s+soup\b/gi, "Oha Soup");
  if (/^\s*uha\s*$/i.test(normalized)) {
    return "Oha Soup";
  }
  return normalized;
}
