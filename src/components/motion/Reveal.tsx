"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useRef, type ReactNode } from "react";
import { registerGsapPlugins } from "./SmoothScrollProvider";
import { MOTION_DURATION, MOTION_EASE, MOTION_STAGGER } from "./tokens";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Optional child selector for sparing staggered reveals (e.g. "[data-reveal-item]") */
  staggerSelector?: string;
  /** Vertical offset in px (transform-only). Kept restrained at 12px default. */
  yOffset?: number;
  delay?: number;
}

/**
 * Progressive-enhancement editorial reveal:
 * - Renders fully visible in SSR/HTML for SEO, screen readers, and no-JS environments.
 * - Animates ONLY transform (`y`) and `opacity` using tokenised durations/easings.
 * - Completely skipped when `prefers-reduced-motion: reduce` is enabled.
 * - Cleans up deterministically via `@gsap/react`'s `useGSAP`.
 */
export function Reveal({
  children,
  className,
  staggerSelector,
  yOffset = 12,
  delay = 0,
}: RevealProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reducedMotion || !containerRef.current) {
        return;
      }

      registerGsapPlugins();

      // Never hide content already within the initial viewport above the fold
      const rect = containerRef.current.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        return;
      }

      const targets = staggerSelector
        ? containerRef.current.querySelectorAll(staggerSelector)
        : containerRef.current;

      if (targets instanceof NodeList && targets.length === 0) {
        return;
      }

      gsap.from(targets, {
        opacity: 0,
        y: yOffset,
        duration: MOTION_DURATION.editorial,
        delay,
        ease: MOTION_EASE.editorial,
        stagger: staggerSelector ? MOTION_STAGGER.editorial : 0,
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top 88%",
          once: true,
        },
      });
    },
    { scope: containerRef, dependencies: [reducedMotion, staggerSelector, yOffset, delay] },
  );

  return (
    <div ref={containerRef} className={className}>
      {children}
    </div>
  );
}
