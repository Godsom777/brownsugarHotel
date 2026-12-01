import localFont from "next/font/local";

/**
 * Self-hosted Display Serif (Galink Regular — expressive high-contrast editorial serif).
 * Note: Galink carries a 1001Fonts Free For Personal Use license (see `public/fonts/fallback/GALINK-EULA.txt`);
 * obtain a commercial web license from the author prior to live commercial deployment.
 */
export const displayFont = localFont({
  src: [
    {
      path: "../../public/fonts/fallback/Galink.ttf",
      weight: "400",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
  preload: true,
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

/**
 * Self-hosted UI & Body Sans (Aileron — CC0 1.0 Public Domain neo-grotesque).
 * Features native tabular lining numerals (fixed digit advance widths across 0–9)
 * and crisp legibility across body prose, navigation, and menu ledgers.
 * Aileron-SemiBold covers weights 500–600 to prevent faux-bolding on `font-medium` utilities.
 */
export const sansFont = localFont({
  src: [
    {
      path: "../../public/fonts/fallback/Aileron-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/fallback/Aileron-SemiBold.otf",
      weight: "500 600",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["Helvetica Neue", "Arial", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});
