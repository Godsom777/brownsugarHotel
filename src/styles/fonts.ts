import localFont from "next/font/local";

/**
 * Self-hosted Display Serif (Pairing B fallback: Newsreader SIL OFL 1.1).
 * Drop-in replacement path when a commercial Canela Deck web license is active:
 * place licensed WOFF2 files in `public/fonts/licensed/` (git-ignored) and update `src`.
 */
export const displayFont = localFont({
  src: [
    {
      path: "../../public/fonts/fallback/Newsreader-Variable-Latin.woff2",
      weight: "300 400",
      style: "normal",
    },
    {
      path: "../../public/fonts/fallback/Newsreader-Variable-Latin-Italic.woff2",
      weight: "300 400",
      style: "italic",
    },
  ],
  variable: "--font-display",
  display: "swap",
  preload: true,
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

/**
 * Self-hosted UI & Menu Sans (Satoshi — Indian Type Foundry Free Font License).
 * Served as official unaltered WOFF2 files per ITF FFL.txt.
 * Includes native Nigerian Naira sign (₦, U+20A6) and OpenType tabular lining numerals (tnum/lnum).
 */
export const sansFont = localFont({
  src: [
    {
      path: "../../public/fonts/fallback/Satoshi-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/fallback/Satoshi-Medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
  preload: true,
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});
