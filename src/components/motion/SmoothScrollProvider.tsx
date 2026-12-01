"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

let pluginsRegistered = false;

export function registerGsapPlugins(): void {
  if (typeof window === "undefined" || pluginsRegistered) {
    return;
  }
  gsap.registerPlugin(ScrollTrigger, Flip, useGSAP);
  pluginsRegistered = true;
}

interface MotionContextValue {
  lenis: Lenis | null;
  reducedMotion: boolean;
}

const MotionContext = createContext<MotionContextValue>({
  lenis: null,
  reducedMotion: false,
});

export function useMotion(): MotionContextValue {
  return useContext(MotionContext);
}

interface SmoothScrollProviderProps {
  children: ReactNode;
}

/**
 * Unified animation loop controller:
 * - Drives Lenis from `gsap.ticker` with `lagSmoothing(0)`.
 * - Syncs `ScrollTrigger.update` on every Lenis scroll tick.
 * - Refreshes `ScrollTrigger` after self-hosted fonts and images finish loading.
 * - Completely disables Lenis when `prefers-reduced-motion: reduce` is active.
 */
export function SmoothScrollProvider({ children }: SmoothScrollProviderProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [lenisInstance, setLenisInstance] = useState<Lenis | null>(null);

  useEffect(() => {
    registerGsapPlugins();

    if (reducedMotion) {
      return;
    }

    const lenis = new Lenis({
      autoRaf: false,
      duration: 1.05,
      smoothWheel: true,
      anchors: true,
      prevent: (node: HTMLElement) => Boolean(node.closest("[data-lenis-prevent]")),
    });

    const handleScroll = () => {
      ScrollTrigger.update();
    };

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    lenis.on("scroll", handleScroll);
    gsap.ticker.lagSmoothing(0);
    gsap.ticker.add(tick);

    const frameId = window.requestAnimationFrame(() => {
      setLenisInstance(lenis);
    });

    const refreshTriggers = () => {
      ScrollTrigger.refresh();
    };

    // Refresh ScrollTrigger once self-hosted WOFF2 fonts and images settle
    let cancelled = false;
    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      void document.fonts.ready.then(() => {
        if (!cancelled) {
          refreshTriggers();
        }
      });
    }

    if (document.readyState === "complete") {
      refreshTriggers();
    } else {
      window.addEventListener("load", refreshTriggers, { once: true });
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("load", refreshTriggers);
      gsap.ticker.remove(tick);
      lenis.off("scroll", handleScroll);
      lenis.destroy();
      setLenisInstance(null);
    };
  }, [reducedMotion]);

  const value = useMemo<MotionContextValue>(
    () => ({
      lenis: reducedMotion ? null : lenisInstance,
      reducedMotion,
    }),
    [lenisInstance, reducedMotion],
  );

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}
