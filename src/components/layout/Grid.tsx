import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

export interface ContainerProps {
  children: ReactNode;
  className?: string;
}

export function Container({ children, className }: ContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-[var(--container-max)] px-[var(--container-gutter)]",
        className,
      )}
    >
      {children}
    </div>
  );
}

export interface GridProps {
  children: ReactNode;
  className?: string;
}

/**
 * 12-column responsive layout grid with tokenised gutters.
 */
export function Grid({ children, className }: GridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-4 gap-x-[var(--grid-gutter)] gap-y-[var(--space-4)] md:grid-cols-8 lg:grid-cols-12",
        className,
      )}
    >
      {children}
    </div>
  );
}

export type SectionPolarity = "light" | "subtle" | "dark";
export type SectionSpacing = "sm" | "md" | "lg";

const POLARITY_CLASS: Record<SectionPolarity, string> = {
  light: "bg-[var(--color-bg-canvas)] text-[var(--color-ink-primary)]",
  subtle: "bg-[var(--color-bg-subtle)] text-[var(--color-ink-primary)]",
  dark: "bg-[var(--color-bg-espresso)] text-[var(--color-ink-on-dark)]",
};

const SPACING_CLASS: Record<SectionSpacing, string> = {
  sm: "py-[var(--space-6)] md:py-[var(--space-8)]",
  md: "py-[var(--space-8)] md:py-[var(--space-12)]",
  lg: "py-[var(--space-10)] md:py-[var(--space-16)]",
};

export interface SectionProps {
  id?: string;
  polarity?: SectionPolarity;
  spacing?: SectionSpacing;
  grain?: boolean;
  className?: string;
  "aria-labelledby"?: string;
  children: ReactNode;
}

export function Section({
  id,
  polarity = "light",
  spacing = "md",
  grain = true,
  className,
  "aria-labelledby": ariaLabelledBy,
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      data-polarity={polarity === "dark" ? "dark" : "light"}
      aria-labelledby={ariaLabelledBy}
      className={cn(
        POLARITY_CLASS[polarity],
        SPACING_CLASS[spacing],
        grain && "surface-grain",
        className,
      )}
    >
      <div className="relative z-10">{children}</div>
    </section>
  );
}
