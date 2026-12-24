"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SectionLink } from "@/components/motion";
import { FestiveStar } from "@/components/seasonal";
import { BrandLogo, Icon } from "@/components/ui";
import { getDirectionsUrl } from "@/lib/location/hotel-location";
import { cn } from "@/lib/utils/format";

interface NavItem {
  href: string;
  label: string;
  festive?: boolean;
}

const NAV_LINKS: readonly NavItem[] = [
  { href: "/#seasons-special", label: "Season's Special", festive: true },
  { href: "/#rooms", label: "Rooms" },
  { href: "/#kitchen", label: "Kitchen" },
  { href: "/#gallery", label: "Gallery" },
  { href: "/#contact", label: "Contact" },
];

const MOBILE_DIRECTIONS_URL = getDirectionsUrl();

export function SiteHeader() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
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

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 32);
    };
    const frameId = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <header
      className={cn(
        "z-[var(--z-header)] w-full px-[var(--container-gutter)] transition-[padding,background-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
        isHome
          ? "pointer-events-none fixed inset-x-0 top-0 pt-[var(--space-2)] sm:pt-[var(--space-3)]"
          : "sticky top-0 border-b border-[var(--color-border-subtle)]/70 bg-[var(--color-bg-canvas)]/92 py-[var(--space-1)] backdrop-blur-md",
      )}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-[63rem]">
        <div
          className={cn(
            "relative flex min-h-[3.75rem] items-center justify-between gap-[var(--space-2)] overflow-hidden rounded-[14px] border px-[var(--space-2)] py-[0.375rem] backdrop-blur-md transition-[background-color,box-shadow,border-color] duration-[var(--duration-normal)] ease-[var(--ease-standard)] sm:px-[var(--space-3)]",
            isHome
              ? scrolled
                ? "border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)]/96 shadow-[0_18px_48px_-16px_rgba(18,12,9,0.48)]"
                : "border-[var(--color-bg-paper)]/65 bg-[var(--color-bg-paper)]/92 shadow-[0_14px_40px_-14px_rgba(18,12,9,0.55)]"
              : "border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)]/95 shadow-[var(--shadow-subtle)]",
          )}
        >
          {/* Subtle Holiday Trim Hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85"
            style={{
              background:
                "linear-gradient(90deg, var(--color-festive-pine) 0%, var(--color-accent-on-dark) 50%, var(--color-festive-crimson) 100%)",
            }}
          />
          {/* Official Brand Emblem (standalone — never paired with adjacent brand text) */}
          <Link
            href="/"
            className="inline-flex min-h-[var(--size-touch-min)] items-center text-[var(--color-ink-primary)] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:opacity-80"
          >
            <span className="sr-only">Brown Sugar Hotel &amp; Apartment Owerri — Home</span>
            <BrandLogo aria-hidden={true} className="h-[2.65rem] w-auto sm:h-[2.9rem]" />
          </Link>

          {/* Desktop Centered Editorial Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-[0.25rem] lg:gap-[var(--space-1)] md:flex"
          >
            {NAV_LINKS.map((item) => (
              <SectionLink
                key={item.href}
                href={item.href}
                className={cn(
                  "type-small inline-flex min-h-[var(--size-touch-min)] items-center gap-[0.375rem] whitespace-nowrap rounded-[8px] px-[0.75rem] font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] lg:px-[var(--space-2)]",
                  item.festive
                    ? "bg-[var(--color-festive-pine-bg)]/85 text-[var(--color-festive-pine)] hover:bg-[var(--color-festive-pine-bg)] hover:text-[var(--color-festive-pine-hover)]"
                    : "text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)]/70 hover:text-[var(--color-ink-primary)]",
                )}
              >
                {item.festive ? <FestiveStar className="text-[0.875rem]" /> : null}
                <span>{item.label}</span>
              </SectionLink>
            ))}
          </nav>

          {/* Desktop High-Contrast Dark CTA Pill */}
          <div className="hidden items-center md:flex">
            <SectionLink
              href="/#contact"
              className="type-small inline-flex min-h-[var(--size-touch-min)] items-center justify-center rounded-[10px] bg-[var(--color-bg-espresso)] px-[var(--space-3)] font-medium text-[var(--color-ink-on-dark)] transition-[background-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-accent-primary)] active:translate-y-[1px]"
            >
              Book a Room
            </SectionLink>
          </div>

          {/* Mobile Drawer Trigger (>= 44px touch target) */}
          <button
            ref={toggleBtnRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[10px] bg-[var(--color-bg-espresso)] text-[var(--color-ink-on-dark)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-accent-primary)] md:hidden"
          >
            <Icon name={menuOpen ? "close" : "bars"} className="text-[1.0625rem]" />
          </button>
        </div>

        {/* Accessible Floating Mobile Navigation Drawer (data-lenis-prevent preserves native scroll) */}
        {menuOpen ? (
          <div
            id="mobile-nav-drawer"
            data-lenis-prevent
            className="mt-[var(--space-1)] rounded-[14px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)]/98 p-[var(--space-3)] shadow-[0_24px_56px_-18px_rgba(18,12,9,0.5)] backdrop-blur-md md:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-[var(--space-0-5)]">
              {NAV_LINKS.map((item) => (
                <SectionLink
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cn(
                    "type-body inline-flex min-h-[var(--size-touch-min)] items-center justify-between border-b border-[var(--color-border-subtle)]/80 px-[var(--space-1)] last:border-b-0",
                    item.festive
                      ? "font-medium text-[var(--color-festive-pine)]"
                      : "text-[var(--color-ink-primary)]",
                  )}
                >
                  <span className="inline-flex items-center gap-[var(--space-1)]">
                    {item.festive ? <FestiveStar className="text-[0.95rem]" /> : null}
                    <span>{item.label}</span>
                  </span>
                  <Icon
                    name="arrow-right"
                    className={cn(
                      "text-[0.8125rem]",
                      item.festive
                        ? "text-[var(--color-festive-pine)]"
                        : "text-[var(--color-ink-secondary)]",
                    )}
                  />
                </SectionLink>
              ))}
              <div className="grid grid-cols-1 gap-[var(--space-1)] pt-[var(--space-2)] sm:grid-cols-2">
                <SectionLink
                  href="/#contact"
                  onClick={() => setMenuOpen(false)}
                  className="type-small inline-flex min-h-[var(--size-touch-min)] w-full items-center justify-center gap-[var(--space-1)] rounded-[10px] bg-[var(--color-bg-espresso)] px-[var(--space-3)] font-medium text-[var(--color-ink-on-dark)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-accent-primary)]"
                >
                  <span>Book a Room</span>
                  <Icon name="arrow-right" />
                </SectionLink>
                <a
                  href={MOBILE_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="type-small inline-flex min-h-[var(--size-touch-min)] w-full items-center justify-center gap-[var(--space-1)] rounded-[10px] border border-[var(--color-border-strong)] bg-transparent px-[var(--space-3)] font-medium text-[var(--color-ink-primary)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-ink-primary)] hover:bg-[var(--color-bg-subtle)]"
                >
                  <Icon name="directions" className="text-[var(--color-accent-primary)]" />
                  <span>Get Directions</span>
                </a>
              </div>
            </nav>
          </div>
        ) : null}
      </div>
    </header>
  );
}
