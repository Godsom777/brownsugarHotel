"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/motion";

interface SnowFlake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  opacity: number;
  isWarmGold: boolean;
}

/**
 * Featherlight ambient Christmas snowfall & warm champagne-frost motes.
 * - Strictly decorative (`aria-hidden="true"`, `pointer-events-none`, fixed overlay = 0 CLS).
 * - Uses gentle sinusoidal curl-like drift currents for organic Apple-smooth motion.
 * - Completely disabled under `prefers-reduced-motion: reduce` and paused when tab is hidden.
 */
export function FestiveSnowCanvas() {
  const reducedMotion = usePrefersReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationFrameId = 0;
    let isPaused = document.hidden;

    const createFlakes = (w: number, h: number): SnowFlake[] => {
      const count = w < 640 ? 14 : w < 1024 ? 22 : 30;
      const flakes: SnowFlake[] = [];
      for (let i = 0; i < count; i++) {
        // Deterministic-feeling spread with gentle variety in depth
        const depth = (i % 5) / 4; // 0 (far) to 1 (near)
        flakes.push({
          x: ((i * 137.5) % 100) * 0.01 * w,
          y: ((i * 73.1) % 100) * 0.01 * h,
          radius: 1.1 + depth * 1.9,
          speedY: 0.22 + depth * 0.36,
          swayAmp: 0.18 + depth * 0.26,
          swayFreq: 0.00045 + (i % 4) * 0.00014,
          phase: i * 1.15,
          opacity: 0.14 + depth * 0.24,
          isWarmGold: i % 4 === 0,
        });
      }
      return flakes;
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    let flakes = createFlakes(width, height);

    const handleResize = () => {
      resize();
      flakes = createFlakes(width, height);
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused && animationFrameId === 0) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    const render = (now: number) => {
      if (isPaused) {
        animationFrameId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i]!;
        const driftX =
          Math.sin(now * flake.swayFreq + flake.phase) * flake.swayAmp +
          Math.cos(now * flake.swayFreq * 0.55 + flake.y * 0.006) * (flake.swayAmp * 0.45);

        flake.y += flake.speedY;
        flake.x += driftX;

        if (flake.y > height + 8) {
          flake.y = -8;
          flake.x = (((flake.x + width * 0.37) % width) + width) % width;
        }
        if (flake.x > width + 8) flake.x = -8;
        if (flake.x < -8) flake.x = width + 8;

        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = flake.isWarmGold
          ? `rgba(216, 149, 85, ${flake.opacity.toFixed(3)})`
          : `rgba(255, 253, 249, ${(flake.opacity * 1.1).toFixed(3)})`;
        ctx.fill();
      }

      animationFrameId = window.requestAnimationFrame(render);
    };

    window.addEventListener("resize", handleResize, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);
    if (!isPaused) {
      animationFrameId = window.requestAnimationFrame(render);
    }

    return () => {
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] h-full w-full"
    />
  );
}
