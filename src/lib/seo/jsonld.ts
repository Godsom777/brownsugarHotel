import type { MenuCategoryWithItems } from "@/lib/db/menu-importer";
import type { PublicRoom } from "@/lib/db/public-data";
import {
  DEFAULT_HOTEL_COORDINATES,
  HOTEL_GOOGLE_MAPS_SHARE_URL,
} from "@/lib/location/hotel-location";

export interface HotelJsonLdInput {
  siteUrl: string;
  rooms: PublicRoom[];
  menu: MenuCategoryWithItems[];
  location?: {
    lat: number;
    lng: number;
    googleMapsShareUrl?: string;
  };
}

export function buildHotelJsonLd({ siteUrl, rooms, menu, location }: HotelJsonLdInput) {
  const normalizedUrl = siteUrl.replace(/\/+$/, "");
  const hotelLat = location?.lat ?? DEFAULT_HOTEL_COORDINATES.lat;
  const hotelLng = location?.lng ?? DEFAULT_HOTEL_COORDINATES.lng;
  const hotelMapsUrl = location?.googleMapsShareUrl ?? HOTEL_GOOGLE_MAPS_SHARE_URL;
  const lowestRate = rooms.reduce(
    (min, room) => Math.min(min, room.ratePerNightNaira),
    rooms[0]?.ratePerNightNaira ?? 35000,
  );
  const highestRate = rooms.reduce(
    (max, room) => Math.max(max, room.ratePerNightNaira),
    rooms[0]?.ratePerNightNaira ?? 150000,
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Hotel",
        "@id": `${normalizedUrl}/#hotel`,
        name: "Brown Sugar Hotels and Apartments",
        logo: `${normalizedUrl}/images/brand-logo.svg`,
        url: normalizedUrl,
        description:
          "Boutique hospitality, quiet courtyard rooms, and an all-day kitchen in Egbu, Owerri North, Imo State, Nigeria.",
        priceRange: `₦${lowestRate.toLocaleString("en-NG")} - ₦${highestRate.toLocaleString("en-NG")}`,
        currenciesAccepted: "NGN",
        checkinTime: "14:00+01:00",
        checkoutTime: "12:00+01:00",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road",
          addressLocality: "Owerri",
          addressRegion: "Imo State",
          postalCode: "460105",
          addressCountry: "NG",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: hotelLat,
          longitude: hotelLng,
        },
        hasMap: hotelMapsUrl,
        telephone: "+2348133238280",
        email: "[reservations@brownsugarhotel.com]",
        containsPlace: rooms.map((room) => ({
          "@type": "HotelRoom",
          name: room.name.replace(" [PLACEHOLDER]", ""),
          description: room.tagline,
          occupancy: {
            "@type": "QuantitativeValue",
            maxValue: room.capacityGuests,
          },
          floorSize: {
            "@type": "QuantitativeValue",
            value: room.sizeSqm,
            unitCode: "MTK",
          },
        })),
      },
      {
        "@type": "Restaurant",
        "@id": `${normalizedUrl}/#kitchen`,
        name: "The Kitchen at Brown Sugar Hotels and Apartments",
        url: `${normalizedUrl}/menu`,
        servesCuisine: ["Nigerian", "Eastern Nigerian", "Contemporary Grill"],
        priceRange: "₦₦₦",
        currenciesAccepted: "NGN",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road",
          addressLocality: "Owerri",
          addressRegion: "Imo State",
          addressCountry: "NG",
        },
        hasMenu: {
          "@type": "Menu",
          name: "All-Day Dining & Cellar Menu",
          url: `${normalizedUrl}/menu`,
          hasMenuSection: menu.map((category) => ({
            "@type": "MenuSection",
            name: category.name,
            hasMenuItem: category.items
              .filter((item) => item.isAvailable)
              .slice(0, 6)
              .map((item) => ({
                "@type": "MenuItem",
                name: item.name,
                description: item.description,
                offers: {
                  "@type": "Offer",
                  priceCurrency: "NGN",
                  price: item.priceNaira,
                },
              })),
          })),
        },
      },
    ],
  };
}
