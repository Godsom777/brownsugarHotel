import { headers } from "next/headers";
import {
  ContactSection,
  GallerySection,
  HeroSection,
  MenuSection,
  RoomsSection,
  SeasonalSection,
} from "@/components/sections";
import { getPublicHotelData } from "@/lib/db/public-data";
import { getClientEnv } from "@/lib/env/client";
import { buildHotelJsonLd } from "@/lib/seo/jsonld";

interface HomePageProps {
  searchParams: Promise<{ room?: string | string[] }>;
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const [{ menu, rooms }, requestHeaders, resolvedParams] = await Promise.all([
    getPublicHotelData(),
    headers(),
    searchParams,
  ]);
  const initialRoomSlug = typeof resolvedParams.room === "string" ? resolvedParams.room : undefined;
  const nonce = requestHeaders.get("x-nonce") ?? undefined;
  const { NEXT_PUBLIC_APP_URL } = getClientEnv();

  const jsonLd = buildHotelJsonLd({
    siteUrl: NEXT_PUBLIC_APP_URL,
    rooms,
    menu,
  });

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection />
      <SeasonalSection />
      <RoomsSection rooms={rooms} />
      <MenuSection categories={menu} />
      <GallerySection />
      <ContactSection rooms={rooms} initialRoomSlug={initialRoomSlug} />
    </main>
  );
}
