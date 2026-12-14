import { headers } from "next/headers";
import {
  ContactSection,
  GallerySection,
  HeroSection,
  MenuSection,
  RoomsSection,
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
  const {
    NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_HOTEL_LAT,
    NEXT_PUBLIC_HOTEL_LNG,
    NEXT_PUBLIC_GOOGLE_MAPS_URL,
  } = getClientEnv();

  const jsonLd = buildHotelJsonLd({
    siteUrl: NEXT_PUBLIC_APP_URL,
    rooms,
    menu,
    location: {
      lat: NEXT_PUBLIC_HOTEL_LAT,
      lng: NEXT_PUBLIC_HOTEL_LNG,
      googleMapsShareUrl: NEXT_PUBLIC_GOOGLE_MAPS_URL,
    },
  });

  return (
    <main id="main-content" tabIndex={-1}>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <HeroSection />
      <RoomsSection rooms={rooms} />
      <MenuSection categories={menu} />
      <GallerySection />
      <ContactSection rooms={rooms} initialRoomSlug={initialRoomSlug} />
    </main>
  );
}
