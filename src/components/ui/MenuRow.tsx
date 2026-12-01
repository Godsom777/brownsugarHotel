import type { DietaryTag } from "@/lib/db/csv-parser";
import { cn } from "@/lib/utils/format";
import { Badge, type BadgeTone } from "./Badge";
import { Price } from "./Typography";

const DIETARY_META: Record<DietaryTag, { label: string; tone: BadgeTone }> = {
  vegetarian: { label: "Vegetarian", tone: "sage" },
  vegan: { label: "Vegan", tone: "sage" },
  "gluten-free": { label: "Gluten-Free", tone: "neutral" },
  "dairy-free": { label: "Dairy-Free", tone: "neutral" },
  spicy: { label: "Spiced", tone: "ochre" },
  "contains-nuts": { label: "Contains Nuts", tone: "ochre" },
  halal: { label: "Halal", tone: "sage" },
  signature: { label: "House Signature", tone: "neutral" },
};

export interface MenuRowProps {
  name: string;
  description?: string;
  priceNaira: number;
  dietaryTags?: DietaryTag[];
  isAvailable?: boolean;
  className?: string;
}

/**
 * Boutique menu sheet row:
 * - Dish title left, dotted hairline cane leader, right-aligned ₦ price in tabular lining numerals.
 * - Provenance description and semantic dietary tags sit cleanly beneath the leader.
 */
export function MenuRow({
  name,
  description,
  priceNaira,
  dietaryTags = [],
  isAvailable = true,
  className,
}: MenuRowProps) {
  return (
    <article
      className={cn(
        "border-b border-[var(--color-border-subtle)] py-[var(--space-2)] last:border-b-0",
        !isAvailable && "opacity-65",
        className,
      )}
    >
      <div className="flex items-baseline justify-between gap-[var(--space-2)]">
        <h3 className="type-h4 text-[var(--color-ink-primary)]">{name}</h3>
        <span
          aria-hidden="true"
          className="hidden min-w-[var(--space-3)] flex-1 border-b border-dotted border-[var(--color-border-strong)] sm:block"
        />
        <Price amountNaira={priceNaira} className="type-body text-[var(--color-ink-primary)]" />
      </div>

      {description ? (
        <p className="type-small mt-[var(--space-0-5)] max-w-[54ch] text-[var(--color-ink-secondary)]">
          {description}
        </p>
      ) : null}

      {dietaryTags.length > 0 || !isAvailable ? (
        <div className="mt-[var(--space-1)] flex flex-wrap items-center gap-[var(--space-1)]">
          {!isAvailable ? <Badge tone="claret">Currently Unavailable</Badge> : null}
          {dietaryTags.map((tag) => {
            const meta = DIETARY_META[tag];
            return (
              <Badge key={tag} tone={meta.tone}>
                {meta.label}
              </Badge>
            );
          })}
        </div>
      ) : null}
    </article>
  );
}
