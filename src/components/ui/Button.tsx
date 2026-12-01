import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";
import { SectionLink } from "@/components/motion/SectionLink";
import { cn } from "@/lib/utils/format";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "inverse";

const BASE_BUTTON_CLASS = [
  "inline-flex items-center justify-center gap-[var(--space-1)]",
  "min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)]",
  "px-[var(--space-3)] py-[var(--space-1)]",
  "rounded-[var(--radius-xs)] type-small font-medium tracking-[0.01em]",
  "transition-[background-color,border-color,color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
  "cursor-pointer select-none disabled:pointer-events-none disabled:opacity-50",
].join(" ");

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-accent-primary)] text-[var(--color-bg-paper)] border border-transparent hover:bg-[var(--color-accent-hover)] active:translate-y-[1px]",
  secondary:
    "bg-transparent text-[var(--color-ink-primary)] border border-[var(--color-border-strong)] hover:border-[var(--color-ink-primary)] hover:bg-[var(--color-bg-subtle)]",
  ghost:
    "bg-transparent text-[var(--color-ink-primary)] border border-transparent hover:bg-[var(--color-bg-subtle)]",
  inverse:
    "bg-[var(--color-bg-canvas)] text-[var(--color-ink-primary)] border border-transparent hover:bg-[var(--color-bg-subtle)]",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  type = "button",
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(BASE_BUTTON_CLASS, VARIANT_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </button>
  );
}

export interface ButtonLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  variant?: ButtonVariant;
  children: ReactNode;
}

export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
  ...props
}: ButtonLinkProps) {
  return (
    <SectionLink
      href={href}
      className={cn(BASE_BUTTON_CLASS, VARIANT_CLASSES[variant], className)}
      {...props}
    >
      {children}
    </SectionLink>
  );
}
