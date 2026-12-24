import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteFooter, SiteHeader, SkipLink } from "@/components/layout";
import { WebVitalsReporter } from "@/components/monitoring/WebVitalsReporter";
import { SmoothScrollProvider } from "@/components/motion";
import { FestiveSnowCanvas } from "@/components/seasonal";
import { getClientEnv } from "@/lib/env/client";
import { displayFont, sansFont } from "@/styles/fonts";
import "@/styles/globals.css";

const { NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SITE_NAME } = getClientEnv();

export const metadata: Metadata = {
  metadataBase: new URL(NEXT_PUBLIC_APP_URL),
  title: {
    default: `${NEXT_PUBLIC_SITE_NAME} — Boutique Hotel & Kitchen in Egbu, Owerri North`,
    template: `%s — ${NEXT_PUBLIC_SITE_NAME}`,
  },
  description:
    "Brown Sugar Hotel & Apartment in Egbu, Owerri — clean rooms, poolside evenings at Sugar's View, and an all-day kitchen.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: NEXT_PUBLIC_SITE_NAME,
    title: `${NEXT_PUBLIC_SITE_NAME} — Egbu, Owerri`,
    description:
      "Clean rooms, poolside evenings at Sugar's View, and good food till late in Owerri.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Opt into per-request rendering so Next.js injects the proxy CSP nonce on framework scripts.
  await connection();

  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body>
        <SkipLink />
        <WebVitalsReporter />
        <SmoothScrollProvider>
          <FestiveSnowCanvas />
          <SiteHeader />
          {children}
          <SiteFooter />
        </SmoothScrollProvider>
      </body>
    </html>
  );
}
