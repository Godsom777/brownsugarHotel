import type { ReactNode } from "react";
import { cn, formatNaira } from "@/lib/utils/format";

type HeadingTag = "h1" | "h2" | "h3" | "h4" | "p";
type HeadingLevel = "display" | "h1" | "h2" | "h3" | "h4";

export interface HeadingProps {
  as?: HeadingTag;
  level?: HeadingLevel;
  className?: string;
  children: ReactNode;
  id?: string;
}

const HEADING_LEVEL_CLASS: Record<HeadingLevel, string> = {
  display: "type-display",
  h1: "type-h1",
  h2: "type-h2",
  h3: "type-h3",
  h4: "type-h4",
};

export function Heading({ as = "h2", level, className, children, id }: HeadingProps) {
  const Component = as;
  const resolvedLevel: HeadingLevel = level ?? (as === "p" ? "h3" : as);

  return (
    <Component id={id} className={cn(HEADING_LEVEL_CLASS[resolvedLevel], className)}>
      {children}
    </Component>
  );
}

type TextVariant = "body-lg" | "body" | "small" | "caption" | "overline";
type TextTone = "primary" | "secondary" | "on-dark" | "muted-dark" | "accent" | "accent-dark";

const TEXT_VARIANT_CLASS: Record<TextVariant, string> = {
  "body-lg": "type-body-lg",
  body: "type-body",
  small: "type-small",
  caption: "type-caption",
  overline: "type-overline",
};

const TEXT_TONE_CLASS: Record<TextTone, string> = {
  primary: "text-[var(--color-ink-primary)]",
  secondary: "text-[var(--color-ink-secondary)]",
  "on-dark": "text-[var(--color-ink-on-dark)]",
  "muted-dark": "text-[var(--color-ink-muted-on-dark)]",
  accent: "text-[var(--color-accent-primary)]",
  "accent-dark": "text-[var(--color-accent-on-dark)]",
};

export interface TextProps {
  as?: "p" | "span" | "div";
  variant?: TextVariant;
  tone?: TextTone;
  className?: string;
  children: ReactNode;
}

export function Text({
  as = "p",
  variant = "body",
  tone = "primary",
  className,
  children,
}: TextProps) {
  const Component = as;

  return (
    <Component className={cn(TEXT_VARIANT_CLASS[variant], TEXT_TONE_CLASS[tone], className)}>
      {children}
    </Component>
  );
}

export interface PriceProps {
  amountNaira: number;
  suffix?: string;
  className?: string;
}

/**
 * Formats integer Naira prices with native ₦ glyph and tabular lining numerals
 * so prices align vertically across culinary menus and room tariffs.
 */
export function Price({ amountNaira, suffix, className }: PriceProps) {
  const formatted = formatNaira(amountNaira);

  return (
    <span className={cn("tabular-price whitespace-nowrap font-medium", className)}>
      <span>{formatted}</span>
      {suffix ? (
        <span className="ml-[var(--space-0-5)] font-normal opacity-80">{suffix}</span>
      ) : null}
    </span>
  );
}
