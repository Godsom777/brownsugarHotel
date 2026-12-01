const NAIRA_FORMATTER = new Intl.NumberFormat("en-NG", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

/**
 * Formats a whole integer Naira amount with the official Naira sign (₦)
 * and thousand separators (e.g. 24000 -> "₦24,000").
 */
export function formatNaira(amountNaira: number): string {
  if (!Number.isFinite(amountNaira) || amountNaira < 0) {
    throw new Error(`Invalid Naira amount: ${amountNaira}`);
  }
  return `₦${NAIRA_FORMATTER.format(Math.round(amountNaira))}`;
}

/**
 * Concatenates truthy class names cleanly without external dependencies.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
