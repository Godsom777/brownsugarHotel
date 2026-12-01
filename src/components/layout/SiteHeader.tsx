"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { SectionLink } from "@/components/motion";
import { ButtonLink, Icon } from "@/components/ui";
import { Container } from "./Grid";

const NAV_LINKS = [
  { href: "/#rooms", label: "Rooms & Suites" },
  { href: "/#kitchen", label: "The Kitchen" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#contact", label: "Location & Contact" },
] as const;

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleBtnRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-[var(--z-header)] border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]/95">
      <Container>
        <div className="flex min-h-[4.5rem] items-center justify-between gap-[var(--space-2)]">
          {/* Brand Wordmark (placeholder until SVG logo supplied) */}
          <Link
            href="/"
            className="inline-flex min-h-[var(--size-touch-min)] flex-col justify-center py-[var(--space-0-5)]"
          >
            <span className="font-[family-name:var(--font-display)] text-[1.375rem] leading-none tracking-[-0.015em] text-[var(--color-ink-primary)]">
              Brown Sugar
            </span>
            <span
              aria-hidden="true"
              className="type-overline mt-[2px] text-[0.6875rem] text-[var(--color-ink-secondary)]"
            >
              Egbu · Owerri North
            </span>
          </Link>

          {/* Desktop Editorial Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-[var(--space-1)] lg:flex"
          >
            {NAV_LINKS.map((item) => (
              <SectionLink
                key={item.href}
                href={item.href}
                className="type-small inline-flex min-h-[var(--size-touch-min)] items-center px-[var(--space-2)] text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:text-[var(--color-ink-primary)]"
              >
                {item.label}
              </SectionLink>
            ))}
          </nav>

          {/* Desktop Action */}
          <div className="hidden items-center gap-[var(--space-2)] lg:flex">
            <ButtonLink href="/#contact" variant="primary">
              Enquire for Dates
            </ButtonLink>
          </div>

          {/* Mobile Drawer Trigger (>= 44px touch target) */}
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] text-[var(--color-ink-primary)] lg:hidden"
          >
            <Icon name={menuOpen ? "close" : "bars"} className="text-[1.125rem]" />
          </button>
        </div>
      </Container>

      {/* Accessible Mobile Navigation Drawer (data-lenis-prevent preserves native scroll) */}
      {menuOpen ? (
        <div
          id="mobile-nav-drawer"
          data-lenis-prevent
          className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] py-[var(--space-3)] lg:hidden"
        >
          <Container>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-[var(--space-1)]">
              {NAV_LINKS.map((item) => (
                <SectionLink
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="type-body inline-flex min-h-[var(--size-touch-min)] items-center border-b border-[var(--color-border-subtle)] text-[var(--color-ink-primary)]"
                >
                  {item.label}
                </SectionLink>
              ))}
              <div className="pt-[var(--space-2)]">
                <ButtonLink
                  href="/#contact"
                  variant="primary"
                  className="w-full"
                  onClick={() => setMenuOpen(false)}
                >
                  Enquire for Dates
                </ButtonLink>
              </div>
            </nav>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
