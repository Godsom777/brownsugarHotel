import type { SVGProps } from "react";
import { cn } from "@/lib/utils/format";

export interface BrandLogoProps extends Omit<SVGProps<SVGSVGElement>, "viewBox"> {
  /**
   * Accessible label when rendered standalone. Pass `aria-hidden={true}` when
   * wrapped inside an already-labelled interactive `<Link>` or `<button>`.
   */
  label?: string;
}

/**
 * Official Brown Sugar Hotel & Apartment, Owerri vector emblem.
 * Uses `currentColor` to adapt cleanly across light (Warm Cream) and dark (Deep Espresso) polarities.
 *
 * Brand rule: Always render this emblem standalone — never pair it alongside adjacent
 * brand-name text, since the emblem already incorporates the brand lockup.
 */
export function BrandLogo({
  label = "Brown Sugar Hotel & Apartment, Owerri",
  className,
  "aria-hidden": ariaHidden,
  ...props
}: BrandLogoProps) {
  const isDecorative = ariaHidden === true || ariaHidden === "true";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="90 185 844 655"
      fill="currentColor"
      role={isDecorative ? undefined : "img"}
      aria-label={isDecorative ? undefined : label}
      aria-hidden={ariaHidden}
      focusable="false"
      className={cn("block shrink-0", className)}
      {...props}
    >
      {/* Architectural skyline (four angled towers with window cutouts) */}
      <path
        fillRule="evenodd"
        d="M297 267 L389 193 L389 444 L297 434 Z M338 264 h37 v7 h-37 Z M338 284 h37 v7 h-37 Z M338 304 h37 v7 h-37 Z M338 324 h37 v7 h-37 Z"
      />
      <path
        fillRule="evenodd"
        d="M404 263 L507 307 L507 433 L448 452 L404 446 Z M472 315 h21 v7 h-21 Z M472 335 h21 v7 h-21 Z M472 355 h21 v7 h-21 Z M472 375 h21 v7 h-21 Z M472 395 h21 v7 h-21 Z M472 415 h21 v7 h-21 Z"
      />
      <path
        fillRule="evenodd"
        d="M521 217 L622 193 L622 396 L521 429 Z M574 226 h10 v172 h-10 Z M596 221 h10 v170 h-10 Z"
      />
      <path
        fillRule="evenodd"
        d="M636 281 L727 237 L727 430 L636 394 Z M655 286 h58 v8 h-58 Z M655 305 h58 v8 h-58 Z M655 324 h58 v8 h-58 Z"
      />

      {/* Twin-gable roofline and four-pane arched windows */}
      <path d="M185 513 L305 444 L449 463 L656 397 L842 515 L832 528 L656 420 L449 507 L305 462 L202 515 Z" />
      <path
        fillRule="evenodd"
        d="M274 514 L274 491 A23 23 0 0 1 320 491 L320 514 Z M294.5 468 h5 v46 h-5 Z M274 491 h46 v5 h-46 Z"
      />
      <path
        fillRule="evenodd"
        d="M625 515 L625 485 A36 36 0 0 1 697 485 L697 515 Z M658 449 h6 v66 h-6 Z M625 483 h72 v6 h-72 Z"
      />

      {/* Sweeping horizon arc */}
      <path d="M102 551 Q512 508 922 551 Q512 522 102 551 Z" />

      {/* Embedded emblem typography */}
      <g
        fontFamily='"Arial Black", var(--font-sans), "Helvetica Neue", Arial, sans-serif'
        fontWeight="900"
        textAnchor="middle"
      >
        <text x="510" y="636" textLength="820" lengthAdjust="spacingAndGlyphs">
          <tspan fontSize="88">B</tspan>
          <tspan fontSize="70" letterSpacing="3">
            ROWN{" "}
          </tspan>
          <tspan fontSize="88">S</tspan>
          <tspan fontSize="70" letterSpacing="3">
            UGAR
          </tspan>
        </text>
        <text
          x="510"
          y="698"
          fontSize="43"
          fontWeight="800"
          textLength="650"
          lengthAdjust="spacingAndGlyphs"
        >
          HOTEL &amp; APARTMENT
        </text>
        <text
          x="510"
          y="765"
          fontSize="44"
          fontWeight="800"
          textLength="248"
          lengthAdjust="spacingAndGlyphs"
        >
          OWERRI
        </text>
      </g>

      {/* Tapered rules and interlaced double-diamond ornament */}
      <path d="M164 805 L452 800 L452 810 Z" />
      <path d="M856 805 L568 800 L568 810 Z" />
      <g fill="none" stroke="currentColor" strokeWidth="5.5" strokeLinejoin="miter">
        <polygon points="492,781 516,805 492,829 468,805" />
        <polygon points="528,781 552,805 528,829 504,805" />
        <polygon points="510,791 524,805 510,819 496,805" strokeWidth="4" />
      </g>
    </svg>
  );
}
