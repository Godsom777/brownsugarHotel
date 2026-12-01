"use client";

import { useEffect, useState, type RefObject } from "react";
import { usePrefersReducedMotion } from "@/components/motion";

interface NavigatorConnection {
  saveData?: boolean;
  effectiveType?: string;
}

interface ExtendedNavigator extends Navigator {
  connection?: NavigatorConnection;
  deviceMemory?: number;
}

export interface WebGLHeroState {
  eligible: boolean;
  isInView: boolean;
  fallbackReason: string | null;
}

function detectWebGL2Support(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", {
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    });
    if (!gl) return false;
    const ext = gl.getExtension("WEBGL_lose_context");
    ext?.loseContext();
    return true;
  } catch {
    return false;
  }
}

/**
 * Progressive-enhancement gate for the 3D hero:
 * Never loads the 3D bundle when reduced motion, Save-Data, slow connections,
 * low-power hardware, or missing WebGL2 are detected. Also pauses rendering offscreen.
 */
export function useWebGLHeroEligibility(
  containerRef: RefObject<HTMLElement | null>,
): WebGLHeroState {
  const reducedMotion = usePrefersReducedMotion();
  const [eligible, setEligible] = useState(false);
  const [fallbackReason, setFallbackReason] = useState<string | null>("initial-ssr");
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const evaluate = (): { ok: boolean; reason: string | null } => {
      if (reducedMotion) {
        return { ok: false, reason: "prefers-reduced-motion" };
      }

      const nav = navigator as ExtendedNavigator;
      if (nav.connection?.saveData) {
        return { ok: false, reason: "save-data" };
      }

      const slowTypes = new Set(["slow-2g", "2g", "3g"]);
      if (nav.connection?.effectiveType && slowTypes.has(nav.connection.effectiveType)) {
        return { ok: false, reason: `slow-network:${nav.connection.effectiveType}` };
      }

      if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
        return { ok: false, reason: "low-power-cpu" };
      }

      if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
        return { ok: false, reason: "low-memory" };
      }

      if (!detectWebGL2Support()) {
        return { ok: false, reason: "no-webgl2" };
      }

      return { ok: true, reason: null };
    };

    const result = evaluate();
    const frameId = window.requestAnimationFrame(() => {
      setEligible(result.ok);
      setFallbackReason(result.reason);
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [reducedMotion]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { rootMargin: "120px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [containerRef]);

  return {
    eligible: reducedMotion ? false : eligible,
    isInView,
    fallbackReason: reducedMotion ? "prefers-reduced-motion" : fallbackReason,
  };
}
