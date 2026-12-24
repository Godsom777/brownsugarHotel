"use client";

import useEmblaCarousel from "embla-carousel-react";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Container, Grid, Section } from "@/components/layout";
import { usePrefersReducedMotion } from "@/components/motion";
import { FestiveHollyAccent } from "@/components/seasonal";
import { Heading, Icon, Text } from "@/components/ui";

interface GalleryPlate {
  id: string;
  plateNumber: string;
  title: string;
  caption: string;
  imageSrc?: string;
  imageAlt?: string;
  gradient: string;
}

const GALLERY_PLATES: readonly GalleryPlate[] = [
  {
    id: "evening-courtyard",
    plateNumber: "01",
    title: "Evening Courtyard",
    caption: "Warm lights and a quiet arrival off Egbu-Naze Road.",
    imageSrc: "/images/hero/exterior-twilight.jpg",
    imageAlt: "Brown Sugar Hotel exterior and courtyard illuminated at dusk",
    gradient: "linear-gradient(135deg, #2b1d15 0%, #5c3419 52%, #18110d 100%)",
  },
  {
    id: "sugars-view",
    plateNumber: "02",
    title: "Sugar's View",
    caption: "Poolside tables, open air, and cold drinks after work.",
    imageSrc: "/images/hero/sugars-view-pool.jpg",
    imageAlt: "Sugar's View two-level poolside lounge at Brown Sugar Hotel",
    gradient: "linear-gradient(135deg, #3c2214 0%, #8a491c 48%, #1e1510 100%)",
  },
  {
    id: "bar-lounge",
    plateNumber: "03",
    title: "The Bar & Lounge",
    caption: "Sit down for a hot meal or unwind over drinks.",
    imageSrc: "/images/hero/dining-lounge.jpg",
    imageAlt: "Brown Sugar Hotel interior bar and marble dining tables",
    gradient: "linear-gradient(145deg, #18110d 0%, #422719 58%, #261a14 100%)",
  },
  {
    id: "rooms-suites",
    plateNumber: "04",
    title: "Rooms & Suites",
    caption: "Fresh cotton linens, cool air, and a quiet night's sleep.",
    imageSrc: "/images/rooms/platinum-1.jpg",
    imageAlt: "Platinum executive king bedroom with ambient lighting at Brown Sugar Hotel",
    gradient: "linear-gradient(125deg, #4b3325 0%, #2c1e16 60%, #18110d 100%)",
  },
  {
    id: "kitchen-bakery",
    plateNumber: "05",
    title: "From the Kitchen",
    caption: "Warm bread, peppered grills, and hot Owerri soups served daily.",
    imageSrc: "/images/kitchen/owerri-soup.jpg",
    imageAlt: "Freshly cooked Owerri vegetable soup served hot with swallow at Brown Sugar Kitchen",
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
            <div className="flex items-center gap-[var(--space-1)]">
              <FestiveHollyAccent polarity="dark" />
              <Text variant="overline" tone="accent-dark">
                Gallery · Holiday Evenings
              </Text>
            </div>
            <Heading
              as="h2"
              level="h1"
              id="gallery-heading"
              className="mt-[var(--space-2)] text-[var(--color-ink-on-dark)]"
            >
              Inside Brown Sugar.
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
                aria-label="Previous gallery photo"
                className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] text-[var(--color-ink-on-dark)] transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="chevron-left" />
              </button>
              <button
                type="button"
                onClick={scrollNext}
                disabled={!canScrollNext}
                aria-label="Next gallery photo"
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
          aria-label="Brown Sugar Hotel photo gallery"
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
                  style={plate.imageSrc ? undefined : { background: plate.gradient }}
                >
                  {plate.imageSrc ? (
                    <>
                      <Image
                        src={plate.imageSrc}
                        alt={plate.imageAlt ?? plate.title}
                        fill
                        sizes="(max-width: 640px) 88vw, (max-width: 1024px) 72vw, 58vw"
                        quality={90}
                        className="object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#120c09]/85 via-transparent to-[#120c09]/30"
                      />
                    </>
                  ) : null}
                  <div className="relative z-10 flex h-full flex-col justify-between">
                    <span className="tabular-price type-overline text-[var(--color-accent-on-dark)]">
                      {plate.plateNumber}
                    </span>
                    <p className="type-caption max-w-[44ch] border-t border-[var(--color-ink-on-dark)]/20 pt-[var(--space-2)] text-[var(--color-ink-on-dark)]/90">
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
