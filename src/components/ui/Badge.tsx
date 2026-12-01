import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export type BadgeTone = "neutral" | "sage" | "ochre" | "claret" | "dark";

const BADGE_CLASSES: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--color-bg-subtle)] text-[var(--color-ink-secondary)] border-[var(--color-border-subtle)]",
  sage: "bg-[var(--color-status-sage-bg)] text-[var(--color-status-sage)] border-transparent",
  ochre: "bg-[var(--color-status-ochre-bg)] text-[var(--color-status-ochre)] border-transparent",
  claret: "bg-[var(--color-status-claret-bg)] text-[var(--color-status-claret)] border-transparent",
  dark: "bg-[var(--color-bg-molasses)] text-[var(--color-ink-muted-on-dark)] border-[var(--color-border-on-dark)]",
};

export interface BadgeProps {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "neutral", className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "type-caption inline-flex items-center gap-[var(--space-0-5)] rounded-[var(--radius-xs)] border px-[var(--space-1)] py-[var(--space-0-5)] font-medium",
        BADGE_CLASSES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
