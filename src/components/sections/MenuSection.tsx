"use client";

import gsap from "gsap";
import { Flip } from "gsap/Flip";
import Image from "next/image";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Container, Grid, Section } from "@/components/layout";
import {
  MOTION_DURATION,
  MOTION_EASE,
  registerGsapPlugins,
  SectionLink,
  usePrefersReducedMotion,
} from "@/components/motion";
import { FestiveStar } from "@/components/seasonal";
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

interface KitchenPhoto {
  src: string;
  label: string;
  alt: string;
}

const KITCHEN_PHOTOS: readonly KitchenPhoto[] = [
  {
    src: "/images/kitchen/kitchen-spread.jpg",
    label: "All-Day Kitchen Spread",
    alt: "Spread of freshly cooked Nigerian dishes including jollof rice, spiced chicken, coleslaw, and soup at Brown Sugar Kitchen",
  },
  {
    src: "/images/kitchen/owerri-soup.jpg",
    label: "Owerri Soup & Swallow",
    alt: "Freshly prepared Nigerian vegetable soup served hot with swallow at Brown Sugar Kitchen",
  },
  {
    src: "/images/kitchen/jollof-rice.jpg",
    label: "Jollof Rice, Chicken & Plantain",
    alt: "Plate of jollof rice with spiced chicken, fried plantain, and coleslaw at Brown Sugar Kitchen",
  },
  {
    src: "/images/kitchen/fried-rice.jpg",
    label: "Fried Rice, Chicken & Plantain",
    alt: "Plate of vegetable fried rice with spiced chicken, fried plantain, and coleslaw at Brown Sugar Kitchen",
  },
  {
    src: "/images/kitchen/noodles-omelette.jpg",
    label: "Stir-Fried Noodles & Omelette",
    alt: "Stir-fried noodles topped with vegetable omelette and fried plantain at Brown Sugar Kitchen",
  },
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
  const defaultCategory = categories[0]?.slug ?? "";
  const [selectedCategory, setSelectedCategory] = useState<string>(defaultCategory);
  const [selectedTag, setSelectedTag] = useState<DietaryTag | null>(null);
  const [query, setQuery] = useState("");
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const activePhoto = KITCHEN_PHOTOS[activePhotoIndex % KITCHEN_PHOTOS.length]!;
  const showPrevPhoto = () =>
    setActivePhotoIndex((prev) => (prev - 1 + KITCHEN_PHOTOS.length) % KITCHEN_PHOTOS.length);
  const showNextPhoto = () => setActivePhotoIndex((prev) => (prev + 1) % KITCHEN_PHOTOS.length);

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
    if (query) {
      setQuery("");
    }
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
    setSelectedTag(null);
    setQuery("");
  };

  const filteredCategories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const activeCategory = categories.some((c) => c.slug === selectedCategory)
      ? selectedCategory
      : defaultCategory;

    return categories
      .filter((category) => Boolean(normalizedQuery) || category.slug === activeCategory)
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
  }, [categories, defaultCategory, query, selectedCategory, selectedTag]);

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

  const hasActiveFilter = selectedTag !== null || query.trim() !== "";
  const activeCategorySlug = categories.some((c) => c.slug === selectedCategory)
    ? selectedCategory
    : defaultCategory;

  return (
    <Section id="kitchen" polarity="light" spacing="lg" aria-labelledby="kitchen-heading">
      <Container>
        <Grid className="items-start">
          {/* Sticky Editorial Index & Filters Rail (Cols 1-4) */}
          <aside className="col-span-4 lg:sticky lg:top-[6rem] lg:col-span-4">
            <div className="flex items-center gap-[var(--space-1)]">
              <FestiveStar className="text-[0.85rem] text-[var(--color-festive-pine)]" />
              <Text variant="overline" tone="accent">
                The Kitchen
              </Text>
            </div>
            <Heading as="h2" level="h1" id="kitchen-heading" className="mt-[var(--space-2)]">
              Good food, cooked fresh all day.
            </Heading>
            <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
              Local soups, smoky grills, fresh bread, and cold drinks—served in the lounge or sent
              to your room.
            </Text>

            <SectionLink
              href="#seasons-special"
              className="mt-[var(--space-3)] flex min-h-[var(--size-touch-min)] items-center justify-between gap-[var(--space-2)] rounded-[12px] border border-[var(--color-festive-pine)]/25 bg-[var(--color-festive-pine-bg)]/75 px-[var(--space-2)] py-[var(--space-1)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-festive-pine)]/55 hover:bg-[var(--color-festive-pine-bg)]"
            >
              <span className="flex items-center gap-[var(--space-1)]">
                <FestiveStar className="text-[0.9rem] text-[var(--color-festive-pine)]" />
                <span className="type-caption font-semibold text-[var(--color-festive-pine)]">
                  Christmas Merry Booster · 10 Seasonal Specials
                </span>
              </span>
              <Icon
                name="arrow-right"
                className="text-[0.75rem] text-[var(--color-festive-pine)]"
              />
            </SectionLink>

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
                  placeholder="Search the menu…"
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
                {categories.map((cat) => {
                  const active = activeCategorySlug === cat.slug;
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
                Dietary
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

          {/* Kitchen Photography & Editorial Menu Ledger Sheet (Cols 5-12) */}
          <div className="col-span-4 space-y-[var(--space-4)] md:col-span-8 lg:col-span-7 lg:col-start-6">
            <figure className="group relative aspect-[3/2] w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border-strong)]/60 bg-[var(--color-bg-molasses)] text-[var(--color-ink-on-dark)]">
              <Image
                src={activePhoto.src}
                alt={activePhoto.alt}
                fill
                sizes="(max-width: 1024px) 100vw, 58vw"
                quality={90}
                className="object-cover transition-transform duration-[var(--duration-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.02]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120c09]/70 via-transparent to-[#120c09]/20"
              />
              <div className="relative z-10 flex h-full flex-col justify-between p-[var(--space-3)]">
                <div className="flex items-center justify-between">
                  <span className="tabular-price type-overline rounded-[var(--radius-xs)] bg-[var(--color-bg-espresso)]/80 px-[var(--space-1)] py-[var(--space-0-5)] text-[var(--color-accent-on-dark)] backdrop-blur-sm">
                    From the Kitchen
                  </span>
                  <span className="tabular-price type-caption rounded-[var(--radius-xs)] bg-[var(--color-bg-espresso)]/80 px-[var(--space-1)] py-[var(--space-0-5)] text-[var(--color-ink-on-dark)] backdrop-blur-sm">
                    {activePhotoIndex + 1} / {KITCHEN_PHOTOS.length}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-[var(--space-2)]">
                  <figcaption className="type-small rounded-[var(--radius-xs)] bg-[var(--color-bg-espresso)]/80 px-[var(--space-2)] py-[var(--space-1)] font-medium text-[var(--color-ink-on-dark)] backdrop-blur-sm">
                    {activePhoto.label}
                  </figcaption>
                  <div className="flex items-center gap-[var(--space-1)]">
                    <button
                      type="button"
                      onClick={showPrevPhoto}
                      aria-label="Previous kitchen dish photo"
                      className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/80 text-[var(--color-ink-on-dark)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)]"
                    >
                      <Icon name="chevron-left" />
                    </button>
                    <button
                      type="button"
                      onClick={showNextPhoto}
                      aria-label="Next kitchen dish photo"
                      className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/80 text-[var(--color-ink-on-dark)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)]"
                    >
                      <Icon name="chevron-right" />
                    </button>
                  </div>
                </div>
              </div>
            </figure>

            <div
              ref={listContainerRef}
              className="rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)] md:p-[var(--space-6)]"
            >
              {filteredCategories.length === 0 ? (
                <div className="py-[var(--space-8)] text-center">
                  <Heading as="h3" level="h3">
                    Nothing matched that.
                  </Heading>
                  <Text variant="body" tone="secondary" className="mx-auto mt-[var(--space-1)]">
                    Clear your search or try another category.
                  </Text>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="type-small mt-[var(--space-3)] inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] px-[var(--space-3)] font-medium text-[var(--color-ink-primary)] hover:border-[var(--color-ink-primary)]"
                  >
                    Clear filters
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
                All prices in ₦ (VAT included). Let our staff know about any allergies before you
                order.
              </p>
            </div>
          </div>
        </Grid>
      </Container>
    </Section>
  );
}
