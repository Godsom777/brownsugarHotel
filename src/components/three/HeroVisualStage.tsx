"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { HeroPoster } from "./HeroPoster";
import { useWebGLHeroEligibility } from "./useWebGLHeroEligibility";

const LazyDemeraraCrystalCanvas = dynamic(() => import("./DemeraraCrystalCanvas"), {
  ssr: false,
  loading: () => null,
});

/**
 * Progressive hero visual frame:
 * - Immediately paints the zero-CLS static architectural poster.
 * - Lazy-loads the R3F faceted demerara sugar crystal study ONLY when device,
 *   network, WebGL2, and motion-preference gates all pass.
 */
export function HeroVisualStage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { eligible, isInView } = useWebGLHeroEligibility(containerRef);

  return (
    <div
      ref={containerRef}
      className="relative aspect-[4/5] w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)] lg:aspect-auto lg:min-h-[34rem]"
    >
      <HeroPoster />
      {eligible ? (
        <div className="pointer-events-none absolute inset-0 z-10">
          <LazyDemeraraCrystalCanvas isInView={isInView} />
        </div>
      ) : null}
    </div>
  );
}
