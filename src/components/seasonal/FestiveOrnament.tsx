import { cn } from "@/lib/utils/format";

export interface FestiveStarProps {
  className?: string;
}

/**
 * Crisp Apple-minimal geometric 8-point Christmas star / snowflake ornament (pure SVG, zero emoji).
 */
export function FestiveStar({ className }: FestiveStarProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={cn("inline-block h-[1em] w-[1em] shrink-0", className)}
    >
      <path
        d="M12 2.25V21.75M2.25 12H21.75M5.1 5.1L18.9 18.9M18.9 5.1L5.1 18.9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M12 5.2L10.3 3.5M12 5.2L13.7 3.5M12 18.8L10.3 20.5M12 18.8L13.7 20.5M5.2 12L3.5 10.3M5.2 12L3.5 13.7M18.8 12L20.5 10.3M18.8 12L20.5 13.7"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

export interface FestiveHollyAccentProps {
  className?: string;
  polarity?: "light" | "dark";
}

/**
 * Subtle editorial Christmas sprig divider (evergreen needles + holiday berry dot).
 */
export function FestiveHollyAccent({ className, polarity = "light" }: FestiveHollyAccentProps) {
  const leafColor =
    polarity === "dark"
      ? "text-[var(--color-festive-pine-on-dark)]"
      : "text-[var(--color-festive-pine)]";
  const berryColor =
    polarity === "dark"
      ? "text-[var(--color-festive-gold-on-dark)]"
      : "text-[var(--color-festive-crimson)]";

  return (
    <span aria-hidden="true" className={cn("inline-flex items-center gap-[5px]", className)}>
      <svg
        viewBox="0 0 28 14"
        fill="none"
        focusable="false"
        className="h-[0.875rem] w-[1.75rem] shrink-0"
      >
        <path
          d="M13 7C10.5 3.5 6 2.5 2 5C4.5 7.5 8.5 9.5 13 7Z"
          className={leafColor}
          fill="currentColor"
          fillOpacity="0.88"
        />
        <path
          d="M15 7C17.5 3.5 22 2.5 26 5C23.5 7.5 19.5 9.5 15 7Z"
          className={leafColor}
          fill="currentColor"
          fillOpacity="0.88"
        />
        <circle cx="14" cy="7.2" r="2.2" className={berryColor} fill="currentColor" />
        <circle
          cx="11.6"
          cy="9.4"
          r="1.4"
          className={berryColor}
          fill="currentColor"
          fillOpacity="0.85"
        />
        <circle
          cx="16.4"
          cy="9.4"
          r="1.4"
          className={berryColor}
          fill="currentColor"
          fillOpacity="0.85"
        />
      </svg>
    </span>
  );
}
