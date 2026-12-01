/**
 * Instant-render static poster rendered beneath (or in place of) the lazy 3D hero.
 * Guarantees zero CLS and fast LCP on mobile 4G, Save-Data, low-power, and reduced-motion devices.
 */
export function HeroPoster() {
  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[var(--color-bg-espresso)]"
      aria-hidden="true"
    >
      {/* Warm architectural morning light wash (no neon/purple blobs) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 75% 65% at 68% 28%, rgba(216, 149, 85, 0.24) 0%, rgba(154, 82, 30, 0.12) 42%, rgba(24, 17, 13, 0.96) 100%)",
        }}
      />

      {/* Restrained geometric demerara crystal study (inline SVG, same-origin) */}
      <svg
        viewBox="0 0 640 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="absolute inset-0 h-full w-full opacity-55"
        preserveAspectRatio="xMidYMid slice"
      >
        <g stroke="#D89555" strokeOpacity="0.24" strokeWidth="1">
          <polygon points="340,140 460,235 425,380 280,415 210,275" />
          <line x1="340" y1="140" x2="355" y2="290" />
          <line x1="460" y1="235" x2="355" y2="290" />
          <line x1="425" y1="380" x2="355" y2="290" />
          <line x1="280" y1="415" x2="355" y2="290" />
          <line x1="210" y1="275" x2="355" y2="290" />

          <polygon points="155,470 235,515 215,610 120,585" strokeOpacity="0.18" />
          <line x1="155" y1="470" x2="180" y2="545" strokeOpacity="0.18" />
          <line x1="235" y1="515" x2="180" y2="545" strokeOpacity="0.18" />

          <polygon points="485,465 550,510 530,590 455,560" strokeOpacity="0.2" />
          <line x1="485" y1="465" x2="505" y2="530" strokeOpacity="0.2" />
        </g>

        {/* Subtle architectural hairline registration marks */}
        <line x1="40" y1="40" x2="600" y2="40" stroke="#C9B8A6" strokeOpacity="0.14" />
        <line x1="40" y1="720" x2="600" y2="720" stroke="#C9B8A6" strokeOpacity="0.14" />
      </svg>

      {/* Clearly marked placeholder plate ready for real Egbu courtyard photography */}
      <div className="absolute right-[var(--space-3)] bottom-[var(--space-3)] left-[var(--space-3)] flex items-end justify-between border-t border-[var(--color-border-on-dark)] pt-[var(--space-2)]">
        <div>
          <p className="type-overline text-[var(--color-accent-on-dark)]">
            Plate 01 · Courtyard Light Study
          </p>
          <p className="type-caption mt-[var(--space-0-5)] text-[var(--color-ink-muted-on-dark)]">
            [PHOTOGRAPH PLACEHOLDER — Egbu Courtyard &amp; Facade, 4:5]
          </p>
        </div>
        <span className="tabular-price type-caption text-[var(--color-ink-muted-on-dark)]">
          05°29&apos;N · 07°04&apos;E
        </span>
      </div>
    </div>
  );
}
