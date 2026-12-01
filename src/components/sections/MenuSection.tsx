"use client";

import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Container, Grid, Section } from "@/components/layout";
import {
  MOTION_DURATION,
  MOTION_EASE,
  registerGsapPlugins,
  usePrefersReducedMotion,
} from "@/components/motion";
import { Heading, Icon, MenuRow, Text, TextInput } from "@/components/ui";
import type { DietaryTag } from "@/lib/db/csv-parser";
import type { MenuCategoryWithItems } from "@/lib/db/menu-importer";
import { cn } from "@/lib/utils/format";

const FILTERABLE_DIETARY: Array<{ tag: DietaryTag; label: string }> = [
  { tag: "signature", label: "House Signatures" },
  { tag: "vegetarian", label: "Vegetarian" },
  { tag: "gluten-free", label: "Gluten-Free" },
  { tag: "spicy", label: "Spiced" },
];

export interface MenuSectionProps {
  categories: MenuCategoryWithItems[];
}

/**
 * Interactive boutique menu ledger:
 * - Sticky editorial course index + dietary toggles + live dish search.
 * - Uses GSAP Flip for spatial layout continuity when filtering/switching courses.
 * - Completely disables Flip animations when `prefers-reduced-motion: reduce` is enabled.
 */
export function MenuSection({ categories }: MenuSectionProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<DietaryTag | null>(null);
  const [query, setQuery] = useState("");

  const listContainerRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);

  const captureFlipState = () => {
    if (reducedMotion || !listContainerRef.current) {
      flipStateRef.current = null;
      return;
    }
    registerGsapPlugins();
    const nodes = listContainerRef.current.querySelectorAll("[data-flip-item]");
    if (nodes.length > 0) {
      gsap.killTweensOf(nodes);
      flipStateRef.current = Flip.getState(nodes);
    }
  };

  const handleCategoryChange = (slug: string) => {
    captureFlipState();
    setSelectedCategory(slug);
  };

  const handleTagToggle = (tag: DietaryTag) => {
    captureFlipState();
    setSelectedTag((prev) => (prev === tag ? null : tag));
  };

  const handleSearchChange = (value: string) => {
    captureFlipState();
    setQuery(value);
  };

  const handleResetFilters = () => {
    captureFlipState();
    setSelectedCategory("all");
    setSelectedTag(null);
    setQuery("");
  };

  const filteredCategories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return categories
      .filter((category) => selectedCategory === "all" || category.slug === selectedCategory)
      .map((category) => {
        const matchingItems = category.items.filter((item) => {
          if (selectedTag && !item.dietaryTags.includes(selectedTag)) {
            return false;
          }
          if (normalizedQuery) {
            const haystack = `${item.name} ${item.description} ${category.name}`.toLowerCase();
            if (!haystack.includes(normalizedQuery)) {
              return false;
            }
          }
          return true;
        });

        return {
          ...category,
          items: matchingItems,
        };
      })
      .filter((category) => category.items.length > 0);
  }, [categories, query, selectedCategory, selectedTag]);

  const totalMatchingItems = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [filteredCategories],
  );

  useLayoutEffect(() => {
    const previousState = flipStateRef.current;
    if (!previousState || reducedMotion || !listContainerRef.current) {
      return;
    }
    flipStateRef.current = null;

    const ctx = gsap.context(() => {
      Flip.from(previousState, {
        duration: MOTION_DURATION.editorial,
        ease: MOTION_EASE.editorial,
        simple: true,
        stagger: 0.015,
        onEnter: (elements) =>
          gsap.fromTo(
            elements,
            { opacity: 0, y: 10 },
            {
              opacity: 1,
              y: 0,
              duration: MOTION_DURATION.normal,
              ease: MOTION_EASE.editorial,
              clearProps: "transform,opacity",
            },
          ),
      });
    }, listContainerRef);

    return () => ctx.revert();
  }, [filteredCategories, reducedMotion]);

  const hasActiveFilter = selectedCategory !== "all" || selectedTag !== null || query.trim() !== "";

  return (
    <Section id="kitchen" polarity="light" spacing="lg" aria-labelledby="kitchen-heading">
      <Container>
        <Grid className="items-start">
          {/* Sticky Editorial Index & Filters Rail (Cols 1-4) */}
          <aside className="col-span-4 lg:sticky lg:top-[6rem] lg:col-span-4">
            <Text variant="overline" tone="accent">
              The Kitchen &amp; Cellar
            </Text>
            <Heading as="h2" level="h1" id="kitchen-heading" className="mt-[var(--space-2)]">
              All-day cooking from Owerri markets and the charcoal grill.
            </Heading>
            <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
              Traditional Eastern soups and swallow, smoky rice dishes, peppered proteins, house
              specials, freshly baked breads, and chilled drinks served in the courtyard or in-room.
            </Text>

            {/* Dish Search Input */}
            <div className="mt-[var(--space-4)]">
              <label htmlFor="menu-search" className="sr-only">
                Search menu dishes or ingredients
              </label>
              <div className="relative">
                <Icon
                  name="search"
                  className="pointer-events-none absolute top-1/2 left-[var(--space-2)] -translate-y-1/2 text-[var(--color-ink-secondary)]"
                />
                <TextInput
                  id="menu-search"
                  type="search"
                  value={query}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search dish or ingredient…"
                  className="pl-[var(--space-5)]"
                />
              </div>
            </div>

            {/* Course Navigation Pills */}
            <div className="mt-[var(--space-4)]">
              <Text variant="overline" tone="secondary">
                Courses
              </Text>
              <div
                role="tablist"
                aria-label="Filter menu by course"
                className="mt-[var(--space-2)] flex flex-wrap gap-[var(--space-1)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === "all"}
                  onClick={() => handleCategoryChange("all")}
                  className={cn(
                    "type-small inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border px-[var(--space-2)] transition-colors duration-[var(--duration-fast)]",
                    selectedCategory === "all"
                      ? "border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] text-[var(--color-bg-paper)]"
                      : "border-[var(--color-border-strong)] bg-transparent text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]",
                  )}
                >
                  All Courses
                </button>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.slug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleCategoryChange(cat.slug)}
                      className={cn(
                        "type-small inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border px-[var(--space-2)] transition-colors duration-[var(--duration-fast)]",
                        active
                          ? "border-[var(--color-accent-primary)] bg-[var(--color-accent-primary)] text-[var(--color-bg-paper)]"
                          : "border-[var(--color-border-strong)] bg-transparent text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]",
                      )}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dietary Tag Filters */}
            <div className="mt-[var(--space-4)]">
              <Text variant="overline" tone="secondary">
                Dietary &amp; Notes
              </Text>
              <div className="mt-[var(--space-2)] flex flex-wrap gap-[var(--space-1)]">
                {FILTERABLE_DIETARY.map(({ tag, label }) => {
                  const active = selectedTag === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleTagToggle(tag)}
                      className={cn(
                        "type-caption inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border px-[var(--space-2)] font-medium transition-colors duration-[var(--duration-fast)]",
                        active
                          ? "border-[var(--color-ink-primary)] bg-[var(--color-ink-primary)] text-[var(--color-bg-canvas)]"
                          : "border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink-primary)] hover:text-[var(--color-ink-primary)]",
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Screen-Reader Announcement & Reset */}
            <div className="mt-[var(--space-4)] flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-[var(--space-2)]">
              <p
                role="status"
                aria-live="polite"
                className="tabular-price type-caption text-[var(--color-ink-secondary)]"
              >
                Showing {totalMatchingItems} {totalMatchingItems === 1 ? "dish" : "dishes"}
              </p>
              {hasActiveFilter ? (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="type-caption inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center font-medium text-[var(--color-accent-primary)] underline underline-offset-4 hover:text-[var(--color-accent-hover)]"
                >
                  Clear filters
                </button>
              ) : null}
            </div>
          </aside>

          {/* Editorial Menu Ledger Sheet (Cols 5-12) */}
          <div
            ref={listContainerRef}
            className="col-span-4 rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)] md:col-span-8 md:p-[var(--space-6)] lg:col-span-7 lg:col-start-6"
          >
            {filteredCategories.length === 0 ? (
              <div className="py-[var(--space-8)] text-center">
                <Heading as="h3" level="h3">
                  No dishes match that selection
                </Heading>
                <Text variant="body" tone="secondary" className="mx-auto mt-[var(--space-1)]">
                  Try clearing your search or switching back to all courses.
                </Text>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="type-small mt-[var(--space-3)] inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] px-[var(--space-3)] font-medium text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]"
                >
                  Reset menu view
                </button>
              </div>
            ) : (
              <div className="space-y-[var(--space-6)]">
                {filteredCategories.map((category) => (
                  <div key={category.slug} data-flip-item data-flip-id={`cat-${category.slug}`}>
                    <div className="flex items-baseline justify-between border-b border-[var(--color-ink-primary)] pb-[var(--space-1)]">
                      <Heading as="h3" level="h3">
                        {category.name}
                      </Heading>
                      <span className="tabular-price type-caption text-[var(--color-ink-secondary)]">
                        {String(category.items.length).padStart(2, "0")} items
                      </span>
                    </div>

                    <div className="mt-[var(--space-1)]">
                      {category.items.map((item) => (
                        <div key={item.slug} data-flip-item data-flip-id={`item-${item.slug}`}>
                          <MenuRow
                            name={item.name}
                            description={item.description}
                            priceNaira={item.priceNaira}
                            dietaryTags={item.dietaryTags}
                            isAvailable={item.isAvailable}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <p className="type-caption mt-[var(--space-6)] border-t border-[var(--color-border-subtle)] pt-[var(--space-3)] text-[var(--color-ink-secondary)]">
              All prices are quoted in Nigerian Naira (₦) inclusive of statutory VAT. Inform our
              kitchen team of any nut, shellfish, or gluten allergies prior to ordering.
            </p>
          </div>
        </Grid>
      </Container>
    </Section>
  );
}
