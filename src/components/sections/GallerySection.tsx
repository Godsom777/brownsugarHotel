"use client";

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";
import { Container, Grid, Section } from "@/components/layout";
import { usePrefersReducedMotion } from "@/components/motion";
import { Heading, Icon, Text } from "@/components/ui";

interface GalleryPlate {
  id: string;
  plateNumber: string;
  title: string;
  caption: string;
  aspectSpec: string;
  gradient: string;
}

const GALLERY_PLATES: readonly GalleryPlate[] = [
  {
    id: "courtyard-dawn",
    plateNumber: "01",
    title: "The Internal Courtyard at Dawn",
    caption:
      "[PHOTO PLACEHOLDER] Warm plaster arches, potted palms, and quiet stone seating off the Egbu entrance.",
    aspectSpec: "16:10 · Exterior Daylight",
    gradient: "linear-gradient(135deg, #2b1d15 0%, #5c3419 52%, #18110d 100%)",
  },
  {
    id: "kitchen-hearth",
    plateNumber: "02",
    title: "The Kitchen & Grill Pass",
    caption:
      "[PHOTO PLACEHOLDER] Charcoal-grilled barbecue fish, peppered proteins, and fresh Eastern soups served hot.",
    aspectSpec: "16:10 · Culinary Craft",
    gradient: "linear-gradient(135deg, #3c2214 0%, #8a491c 48%, #1e1510 100%)",
  },
  {
    id: "cane-bar",
    plateNumber: "03",
    title: "The Bar & Evening Lounge",
    caption:
      "[PHOTO PLACEHOLDER] Chilled wines, fine spirits, snooker table, and low-lit timber joinery after dusk.",
    aspectSpec: "16:10 · Evening Ambience",
    gradient: "linear-gradient(145deg, #18110d 0%, #422719 58%, #261a14 100%)",
  },
  {
    id: "suite-linen",
    plateNumber: "04",
    title: "Suite Joinery & Natural Cotton Linen",
    caption:
      "[PHOTO PLACEHOLDER] Hand-finished Nigerian teak headboards, terrazzo basins, and acoustic daylight glazing.",
    aspectSpec: "16:10 · Suite Detail",
    gradient: "linear-gradient(125deg, #4b3325 0%, #2c1e16 60%, #18110d 100%)",
  },
  {
    id: "bakery-table",
    plateNumber: "05",
    title: "Fresh Bakery & All-Day Table",
    caption:
      "[PHOTO PLACEHOLDER] Warm jumbo, butter, and sardine breads alongside hearty rice dishes and house specials.",
    aspectSpec: "16:10 · All-Day Service",
    gradient: "linear-gradient(135deg, #6d3c1a 0%, #3a2316 55%, #1e1510 100%)",
  },
];

export function GallerySection() {
  const reducedMotion = usePrefersReducedMotion();
  const [emblaRef, emblaApi] = useEmblaCarousel({
    align: "start",
    loop: false,
    dragFree: false,
    duration: reducedMotion ? 0 : 28,
  });

  const [selectedIndex, setSelectedIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const syncState = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setCanScrollPrev(emblaApi.canScrollPrev());
    setCanScrollNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const frameId = window.requestAnimationFrame(syncState);
    emblaApi.on("select", syncState);
    emblaApi.on("reInit", syncState);
    return () => {
      window.cancelAnimationFrame(frameId);
      emblaApi.off("select", syncState);
      emblaApi.off("reInit", syncState);
    };
  }, [emblaApi, syncState]);

  const scrollPrev = () => emblaApi?.scrollPrev();
  const scrollNext = () => emblaApi?.scrollNext();

  return (
    <Section id="gallery" polarity="dark" spacing="lg" aria-labelledby="gallery-heading">
      <Container>
        <Grid className="items-end">
          <div className="col-span-4 lg:col-span-6">
            <Text variant="overline" tone="accent-dark">
              Property &amp; Table Gallery
            </Text>
            <Heading
              as="h2"
              level="h1"
              id="gallery-heading"
              className="mt-[var(--space-2)] text-[var(--color-ink-on-dark)]"
            >
              Spaces shaped by timber, plaster, and warm light.
            </Heading>
          </div>

          <div className="col-span-4 flex items-center justify-between gap-[var(--space-3)] lg:col-span-5 lg:col-start-8 lg:justify-end">
            <p
              aria-live="polite"
              className="tabular-price type-small text-[var(--color-ink-muted-on-dark)]"
            >
              {String(selectedIndex + 1).padStart(2, "0")} /{" "}
              {String(GALLERY_PLATES.length).padStart(2, "0")}
            </p>
            <div className="flex items-center gap-[var(--space-1)]">
              <button
                type="button"
                onClick={scrollPrev}
                disabled={!canScrollPrev}
                aria-label="Previous gallery plate"
                className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] text-[var(--color-ink-on-dark)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="chevron-left" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={!canScrollNext}
                aria-label="Next gallery plate"
                className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] text-[var(--color-ink-on-dark)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="chevron-right" />
              </button>
            </div>
          </div>
        </Grid>

        {/* Embla Carousel Viewport */}
        <div
          ref={emblaRef}
          role="region"
          aria-roledescription="carousel"
          aria-label="Brown Sugar Hotel photography plates"
          className="mt-[var(--space-6)] overflow-hidden"
        >
          <div className="-ml-[var(--space-3)] flex">
            {GALLERY_PLATES.map((plate) => (
              <figure
                key={plate.id}
                className="min-w-0 shrink-0 grow-0 basis-[88%] pl-[var(--space-3)] sm:basis-[72%] lg:basis-[58%]"
              >
                <div
                  className="relative aspect-[16/10] w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] p-[var(--space-4)]"
                  style={{ background: plate.gradient }}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="tabular-price type-overline text-[var(--color-accent-on-dark)]">
                        Plate {plate.plateNumber}
                      </span>
                      <span className="type-caption text-[var(--color-ink-muted-on-dark)]">
                        {plate.aspectSpec}
                      </span>
                    </div>
                    <p className="type-caption max-w-[44ch] border-t border-[var(--color-border-on-dark)] pt-[var(--space-2)] text-[var(--color-ink-muted-on-dark)]">
                      {plate.caption}
                    </p>
                  </div>
                </div>
                <figcaption className="mt-[var(--space-2)] flex items-baseline justify-between gap-[var(--space-2)]">
                  <span className="type-h4 text-[var(--color-ink-on-dark)]">{plate.title}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </Container>
    </Section>
  );
}
