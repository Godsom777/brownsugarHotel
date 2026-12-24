"use client";

import { useMemo, useState } from "react";
import { Container, Section } from "@/components/layout";
import { Reveal, SectionLink } from "@/components/motion";
import { FestiveHollyAccent, FestiveStar } from "@/components/seasonal";
import { Heading, Icon, Price, Text } from "@/components/ui";
import {
  CHRISTMAS_MERRY_BOOSTER_MENU,
  SEASONAL_FILTERS,
  SEASONAL_PROMO,
  type SeasonalCategory,
  type SeasonalMenuItem,
} from "@/lib/seasonal/christmas-menu";
import { cn } from "@/lib/utils/format";

function getBadgeClasses(badge: string): string {
  if (badge === "Meat Madly") {
    return "bg-[var(--color-festive-crimson-bg)] text-[var(--color-festive-crimson)]";
  }
  if (badge === "Chef's Centerpiece" || badge === "House Special") {
    return "bg-[var(--color-festive-pine-bg)] text-[var(--color-festive-pine)]";
  }
  return "bg-[var(--color-bg-subtle)] text-[var(--color-ink-secondary)]";
}

export interface SeasonalSectionProps {
  /** Destination for the secondary all-day menu button (defaults to `/#kitchen`). */
  allDayMenuHref?: string;
}

/**
 * Apple-inspired, serene Season's Greetings & Christmas Merry Booster showcase:
 * - Centered minimal greeting with generous whitespace and subtle evergreen/gold hairlines.
 * - Three signature holiday centerpiece cards above the complete 10-item Brown Sugar Views menu.
 * - Accessible segmented filter buttons with zero layout shift and strict WCAG 2.2 AA contrast.
 */
export function SeasonalSection({ allDayMenuHref = "/#kitchen" }: SeasonalSectionProps) {
  const [activeFilter, setActiveFilter] = useState<SeasonalCategory>("all");

  const featuredItems = useMemo(
    () => CHRISTMAS_MERRY_BOOSTER_MENU.filter((item) => item.featured),
    [],
  );

  const visibleItems = useMemo<readonly SeasonalMenuItem[]>(() => {
    if (activeFilter === "all") {
      return CHRISTMAS_MERRY_BOOSTER_MENU;
    }
    return CHRISTMAS_MERRY_BOOSTER_MENU.filter((item) => item.category === activeFilter);
  }, [activeFilter]);

  return (
    <Section
      id="seasons-special"
      polarity="light"
      spacing="lg"
      aria-labelledby="seasons-special-heading"
      className="relative overflow-hidden border-b border-[var(--color-border-subtle)]/70"
    >
      {/* Subtle Apple-like luminous winter frost radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[34rem]"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% 0%, rgba(231, 241, 235, 0.78) 0%, rgba(248, 232, 234, 0.24) 45%, rgba(250, 245, 237, 0) 80%)",
        }}
      />

      <Container className="relative z-10">
        {/* Centered Apple-Style Season's Greetings Header */}
        <Reveal>
          <div className="mx-auto flex max-w-[46rem] flex-col items-center text-center">
            <div className="inline-flex items-center gap-[var(--space-1)] rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] px-[var(--space-2)] py-[0.375rem] shadow-[var(--shadow-subtle)]">
              <FestiveStar className="text-[0.875rem] text-[var(--color-festive-pine)]" />
              <span className="type-overline text-[var(--color-festive-pine)]">
                {SEASONAL_PROMO.eyebrow}
              </span>
            </div>

            <Heading
              as="h2"
              level="display"
              id="seasons-special-heading"
              className="mt-[var(--space-3)] text-[var(--color-ink-primary)]"
            >
              {SEASONAL_PROMO.greetingTitle}
            </Heading>

            <Text
              variant="body-lg"
              tone="secondary"
              className="mt-[var(--space-2)] max-w-[54ch] text-center"
            >
              {SEASONAL_PROMO.greetingBody}
            </Text>
          </div>
        </Reveal>

        {/* Three Signature Holiday Centerpieces (Clean Bento Trio) */}
        <Reveal delay={0.06}>
          <div className="mt-[var(--space-6)] grid grid-cols-1 gap-[var(--space-2)] md:grid-cols-3 md:gap-[var(--space-3)]">
            {featuredItems.map((item) => (
              <article
                key={item.slug}
                className="flex flex-col justify-between rounded-[20px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-3)] shadow-[0_12px_36px_-24px_rgba(30,21,16,0.16)] transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:border-[var(--color-festive-pine)]/45 hover:shadow-[0_18px_42px_-24px_rgba(30,77,54,0.2)] sm:p-[var(--space-4)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-[var(--space-1)]">
                    <span className="tabular-price type-caption font-medium text-[var(--color-ink-secondary)]">
                      No. {item.number}
                    </span>
                    {item.badge ? (
                      <span
                        className={cn(
                          "type-caption inline-flex items-center rounded-full px-[0.625rem] py-[0.1875rem] font-medium",
                          getBadgeClasses(item.badge),
                        )}
                      >
                        {item.badge}
                      </span>
                    ) : null}
                  </div>

                  <h3 className="type-h3 mt-[var(--space-2)] text-[var(--color-ink-primary)]">
                    {item.name}
                  </h3>
                  {item.subtitle ? (
                    <p className="type-small mt-[var(--space-1)] text-[var(--color-ink-secondary)]">
                      {item.subtitle}
                    </p>
                  ) : null}
                </div>

                <div className="mt-[var(--space-3)] flex items-baseline justify-between border-t border-[var(--color-border-subtle)]/80 pt-[var(--space-2)]">
                  <span className="type-caption text-[var(--color-ink-secondary)]">
                    {SEASONAL_PROMO.menuVenue}
                  </span>
                  <Price
                    amountNaira={item.priceNaira}
                    className="type-h4 text-[var(--color-ink-primary)]"
                  />
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        {/* Complete 10-Item Apple-Clean Menu Sheet */}
        <Reveal delay={0.1}>
          <div className="mt-[var(--space-5)] overflow-hidden rounded-[24px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] shadow-[0_24px_64px_-32px_rgba(30,21,16,0.14)]">
            {/* Subtle Holiday Trim Hairline */}
            <div
              aria-hidden="true"
              className="h-[3px] w-full"
              style={{
                background:
                  "linear-gradient(90deg, var(--color-festive-pine) 0%, var(--color-accent-on-dark) 50%, var(--color-festive-crimson) 100%)",
              }}
            />

            {/* Sheet Header + Segmented Filter Control */}
            <div className="flex flex-col justify-between gap-[var(--space-3)] border-b border-[var(--color-border-subtle)] px-[var(--space-3)] py-[var(--space-4)] sm:px-[var(--space-5)] lg:flex-row lg:items-end lg:px-[var(--space-6)]">
              <div>
                <div className="flex items-center gap-[var(--space-1)]">
                  <FestiveHollyAccent polarity="light" />
                  <span className="type-overline text-[var(--color-festive-crimson)]">
                    {SEASONAL_PROMO.menuVenue}
                  </span>
                </div>
                <Heading as="h3" level="h2" className="mt-[var(--space-1)]">
                  {SEASONAL_PROMO.menuTitle}
                </Heading>
                <Text variant="small" tone="secondary" className="mt-[var(--space-0-5)]">
                  Limited seasonal selection prepared fresh for Christmas dining and sharing.
                </Text>
              </div>

              <div
                role="group"
                aria-label="Filter Christmas Merry Booster dishes"
                className="flex flex-wrap items-center gap-[0.375rem] rounded-[14px] border border-[var(--color-border-subtle)]/90 bg-[var(--color-bg-canvas)] p-[0.25rem]"
              >
                {SEASONAL_FILTERS.map((filter) => {
                  const isActive = activeFilter === filter.id;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setActiveFilter(filter.id)}
                      className={cn(
                        "type-caption inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[10px] px-[var(--space-2)] font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]",
                        isActive
                          ? "bg-[var(--color-festive-pine)] text-[var(--color-bg-paper)] shadow-[var(--shadow-subtle)]"
                          : "bg-transparent text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-paper)] hover:text-[var(--color-ink-primary)]",
                      )}
                    >
                      {filter.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Two-Column Numbered Ledger */}
            <ol
              aria-label="Christmas Merry Booster menu items"
              className="grid grid-cols-1 divide-y divide-[var(--color-border-subtle)]/75 lg:grid-cols-2 lg:divide-y-0"
            >
              {visibleItems.map((item, idx) => {
                const isRightColumn = idx % 2 === 1;
                const isSecondRowOrBelow = idx >= 2;
                return (
                  <li
                    key={item.slug}
                    className={cn(
                      "flex items-start justify-between gap-[var(--space-2)] px-[var(--space-3)] py-[var(--space-3)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-bg-canvas)]/70 sm:px-[var(--space-5)] lg:px-[var(--space-6)]",
                      isRightColumn && "lg:border-l lg:border-[var(--color-border-subtle)]/75",
                      isSecondRowOrBelow && "lg:border-t lg:border-[var(--color-border-subtle)]/75",
                    )}
                  >
                    <div className="flex min-w-0 items-start gap-[var(--space-2)]">
                      <span
                        aria-hidden="true"
                        className="tabular-price type-caption mt-[0.2rem] inline-flex h-[1.625rem] w-[1.625rem] shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-canvas)] font-medium text-[var(--color-festive-pine)]"
                      >
                        {item.number}
                      </span>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                          <h4 className="type-h4 text-[var(--color-ink-primary)]">{item.name}</h4>
                          {item.badge ? (
                            <span
                              className={cn(
                                "type-caption inline-flex items-center rounded-full px-[0.55rem] py-[0.125rem] font-medium",
                                getBadgeClasses(item.badge),
                              )}
                            >
                              {item.badge}
                            </span>
                          ) : null}
                        </div>
                        {item.subtitle ? (
                          <p className="type-small mt-[0.2rem] text-[var(--color-ink-secondary)]">
                            {item.subtitle}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <Price
                      amountNaira={item.priceNaira}
                      className="type-body mt-[0.1rem] shrink-0 font-semibold text-[var(--color-ink-primary)]"
                    />
                  </li>
                );
              })}
            </ol>

            {/* Clean Apple-Style Card Footer Utility Strip */}
            <div className="flex flex-col items-start justify-between gap-[var(--space-3)] border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]/60 px-[var(--space-3)] py-[var(--space-3)] sm:flex-row sm:items-center sm:px-[var(--space-5)] lg:px-[var(--space-6)]">
              <p className="type-caption text-[var(--color-ink-secondary)]">
                Served fresh at{" "}
                <strong className="font-semibold text-[var(--color-ink-primary)]">
                  Brown Sugar Views
                </strong>{" "}
                &amp; via 24-hour room service. All prices in ₦ (VAT included).
              </p>

              <div className="flex flex-wrap items-center gap-[var(--space-1)]">
                <SectionLink
                  href="/#contact"
                  className="type-small inline-flex min-h-[var(--size-touch-min)] items-center justify-center gap-[var(--space-1)] rounded-[10px] bg-[var(--color-festive-pine)] px-[var(--space-3)] font-medium text-[var(--color-bg-paper)] transition-[background-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-festive-pine-hover)] active:translate-y-[1px]"
                >
                  <span>Reserve a Holiday Table</span>
                  <Icon name="arrow-right" />
                </SectionLink>
                <SectionLink
                  href={allDayMenuHref}
                  className="type-small inline-flex min-h-[var(--size-touch-min)] items-center justify-center rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-bg-paper)] px-[var(--space-2)] font-medium text-[var(--color-ink-primary)] transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:border-[var(--color-ink-primary)] hover:bg-[var(--color-bg-subtle)]"
                >
                  All-Day Menu
                </SectionLink>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
