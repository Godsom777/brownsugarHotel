"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components/layout";
import { SectionLink, usePrefersReducedMotion } from "@/components/motion";
import { FestiveStar } from "@/components/seasonal";
import { Icon } from "@/components/ui";
import { cn } from "@/lib/utils/format";

interface HeroScene {
  id: string;
  label: string;
  src: string;
  alt: string;
  objectPosition: string;
}

const HERO_SCENES = [
  {
    id: "exterior",
    label: "Hotel exterior and courtyard",
    src: "/images/hero/exterior-daytime.jpg",
    alt: "Brown Sugar Hotel exterior facade with stonework, blue walls, and paved courtyard under a clear sky",
    objectPosition: "50% 42%",
  },
  {
    id: "sugars-view",
    label: "Sugar's View poolside lounge",
    src: "/images/hero/sugars-view-pool.jpg",
    alt: "Sugar's View two-level poolside lounge at Brown Sugar Hotel",
    objectPosition: "50% 18%",
  },
  {
    id: "dining-lounge",
    label: "Bar and dining lounge",
    src: "/images/hero/dining-lounge.jpg",
    alt: "Brown Sugar Hotel interior bar and dining lounge",
    objectPosition: "50% 50%",
  },
] as const satisfies readonly [HeroScene, ...HeroScene[]];

const AUTO_ADVANCE_MS = 6500;

export function HeroSection() {
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const selectScene = useCallback((index: number) => {
    setActiveIndex(index);
    setIsPaused(true);
  }, []);

  useEffect(() => {
    if (reducedMotion || isPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SCENES.length);
    }, AUTO_ADVANCE_MS);

    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused]);

  return (
    <section
      aria-labelledby="hero-heading"
      data-polarity="dark"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="surface-grain relative isolate flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-[var(--color-bg-espresso)] text-[var(--color-ink-on-dark)]"
    >
      {/* Full-Bleed Real Property Photography */}
      <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden">
        {HERO_SCENES.map((scene, index) => {
          const isActive = index === activeIndex;
          return (
            <div
              key={scene.id}
              aria-hidden={!isActive}
              className={cn(
                "absolute inset-0 transition-[opacity,transform] duration-[600ms] ease-[var(--ease-editorial)] will-change-[opacity,transform]",
                isActive ? "z-10 scale-100 opacity-100" : "z-0 scale-[1.04] opacity-0",
              )}
            >
              <Image
                src={scene.src}
                alt={scene.alt}
                fill
                priority={index === 0}
                quality={90}
                sizes="100vw"
                style={{ objectPosition: scene.objectPosition }}
                className="object-cover"
              />
            </div>
          );
        })}
      </div>

      {/* Atmospheric Scrim for Text Contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background: [
            "linear-gradient(180deg, rgba(16, 10, 7, 0.5) 0%, rgba(16, 10, 7, 0.06) 26%, rgba(16, 10, 7, 0.14) 52%, rgba(14, 9, 6, 0.9) 100%)",
            "radial-gradient(ellipse 78% 66% at 15% 88%, rgba(14, 9, 6, 0.86) 0%, rgba(18, 12, 9, 0.48) 52%, rgba(18, 12, 9, 0) 85%)",
          ].join(", "),
        }}
      />

      {/* Minimal Bottom Composition: H1 + Subtext + Small Preview Boxes */}
      <div className="relative z-10 w-full pt-[7.5rem] pb-[var(--space-5)] sm:pb-[var(--space-7,3.5rem)] lg:pb-[var(--space-8)]">
        <Container>
          <div className="flex flex-col justify-between gap-[var(--space-4)] lg:flex-row lg:items-end lg:gap-[var(--space-6)]">
            <div className="max-w-[40rem]">
              <div className="mb-[var(--space-2)] inline-flex items-center gap-[var(--space-1)] rounded-full border border-[var(--color-festive-gold-on-dark)]/40 bg-[var(--color-bg-espresso)]/70 px-[0.875rem] py-[0.375rem] backdrop-blur-md">
                <FestiveStar className="text-[0.875rem] text-[var(--color-festive-gold-on-dark)]" />
                <span className="type-overline text-[var(--color-festive-gold-on-dark)]">
                  Season&apos;s Greetings · Christmas at Brown Sugar
                </span>
              </div>

              <h1
                id="hero-heading"
                className="font-[family-name:var(--font-display)] text-[clamp(2.65rem,1.85rem+3.4vw,4.6rem)] leading-[1.03] font-normal tracking-[-0.015em] text-[var(--color-ink-on-dark)]"
              >
                <span className="block">Your Quiet Stay</span>
                <span className="block">in Owerri.</span>
              </h1>

              <p className="mt-[var(--space-2)] max-w-[40ch] text-[clamp(1rem,0.95rem+0.25vw,1.15rem)] leading-[1.58] text-[var(--color-ink-on-dark)]/92 sm:mt-[var(--space-3)]">
                Clean rooms, poolside evenings at Sugar&apos;s View, and good food till late.
              </p>

              <div className="mt-[var(--space-3)] flex flex-wrap items-center gap-[var(--space-1)]">
                <SectionLink
                  href="/#seasons-special"
                  className="type-small inline-flex min-h-[var(--size-touch-min)] items-center gap-[var(--space-1)] rounded-full border border-[var(--color-festive-gold-on-dark)]/45 bg-[var(--color-bg-espresso)]/82 px-[var(--space-3)] font-medium text-[var(--color-ink-on-dark)] backdrop-blur-md transition-[background-color,border-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:border-[var(--color-festive-gold-on-dark)] hover:bg-[var(--color-bg-espresso)] active:translate-y-[1px]"
                >
                  <FestiveStar className="text-[0.875rem] text-[var(--color-festive-gold-on-dark)]" />
                  <span>Explore Christmas Merry Booster</span>
                  <Icon
                    name="arrow-right"
                    className="text-[0.8125rem] text-[var(--color-festive-gold-on-dark)]"
                  />
                </SectionLink>
              </div>
            </div>

            {/* Small Preview Boxes */}
            <div
              role="group"
              aria-label="Property photo previews"
              className="flex items-center gap-[var(--space-1)] sm:gap-[0.75rem]"
            >
              {HERO_SCENES.map((scene, index) => {
                const isActive = index === activeIndex;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => selectScene(index)}
                    aria-pressed={isActive}
                    aria-label={`Show ${scene.label}`}
                    className={cn(
                      "group relative min-h-[var(--size-touch-min)] w-[5.25rem] cursor-pointer overflow-hidden rounded-[10px] border bg-[var(--color-bg-molasses)] transition-[transform,border-color,opacity,box-shadow] duration-[var(--duration-fast)] ease-[var(--ease-standard)] sm:w-[6.75rem]",
                      isActive
                        ? "border-[var(--color-accent-on-dark)] opacity-100 shadow-[0_10px_28px_-8px_rgba(0,0,0,0.75)] ring-1 ring-[var(--color-accent-on-dark)]"
                        : "border-[var(--color-ink-on-dark)]/30 opacity-75 hover:border-[var(--color-ink-on-dark)]/70 hover:opacity-100",
                    )}
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <Image
                        src={scene.src}
                        alt=""
                        fill
                        sizes="120px"
                        quality={70}
                        className="object-cover transition-transform duration-[var(--duration-normal)] ease-[var(--ease-editorial)] group-hover:scale-105"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </Container>
      </div>
    </section>
  );
}
