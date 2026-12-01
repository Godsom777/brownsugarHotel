/**
 * Named JS motion constants mirroring `src/styles/tokens.css`.
 * UI animations stay strictly within 200ms–600ms and animate transform/opacity only.
 */
export const MOTION_DURATION = {
  fast: 0.22,
  normal: 0.36,
  editorial: 0.45,
  slow: 0.6,
} as const;

export const MOTION_EASE = {
  standard: "power2.out",
  editorial: "power3.out",
  outQuart: "power4.out",
} as const;

export const MOTION_STAGGER = {
  subtle: 0.05,
  editorial: 0.06,
} as const;
