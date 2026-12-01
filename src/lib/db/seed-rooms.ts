import { and, asc, eq, notInArray } from "drizzle-orm";
import type { AppDatabase } from "./client";
import { rooms } from "./schema";

export interface RoomSeedEntry {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  capacityGuests: number;
  sizeSqm: number;
  bedConfig: string;
  ratePerNightNaira: number;
  amenities: string[];
  isPlaceholder: boolean;
  sortOrder: number;
}

/**
 * Confirmed room categories and nightly ₦ rates for Brown Sugar Hotel
 * (Plot 5 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri).
 */
export const HOTEL_ROOMS: readonly RoomSeedEntry[] = [
  {
    slug: "exclusive",
    name: "Exclusive",
    tagline: "Crisp, tranquil guest room proportioned for effortless overnight stays in Owerri.",
    description:
      "A refined entry sanctuary offering quiet comfort along Egbu-Naze Road, with crisp cotton bedding, walk-in rain shower, high-speed Wi-Fi, and 24-hour uninterrupted power.",
    capacityGuests: 2,
    sizeSqm: 24,
    bedConfig: "1 Queen Bed",
    ratePerNightNaira: 35000,
    amenities: [
      "Queen bed with crisp cotton linens",
      "Walk-in rain shower",
      "High-speed Wi-Fi",
      "Smart flat-screen TV",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 10,
  },
  {
    slug: "premium",
    name: "Premium",
    tagline: "Extra floor space with warm timber finishes and a dedicated work nook.",
    description:
      "Tailored for business and leisure travellers alike, the Premium room balances restful lighting with a practical desk space, modern bath finishes, and direct kitchen service.",
    capacityGuests: 2,
    sizeSqm: 28,
    bedConfig: "1 Queen Bed",
    ratePerNightNaira: 40000,
    amenities: [
      "Queen bed with organic cotton linens",
      "Dedicated work desk",
      "Walk-in rain shower",
      "High-speed Wi-Fi",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 20,
  },
  {
    slug: "deluxe",
    name: "Deluxe",
    tagline: "Generous boutique proportions with a king bed and calm natural daylight.",
    description:
      "Designed for unhurried rest in Owerri, the Deluxe category pairs a spacious king sleeping area with a comfortable seating corner, minibar access, and 24-hour room service.",
    capacityGuests: 2,
    sizeSqm: 32,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 45000,
    amenities: [
      "King bed with luxury linens",
      "Seating corner & writing desk",
      "Walk-in rain shower",
      "24-hour room service",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 30,
  },
  {
    slug: "superior",
    name: "Superior",
    tagline: "Elevated comfort with acoustic glazing, lounge seating, and refined joinery.",
    description:
      "A step up in space and stillness, the Superior room features bespoke hardwood furnishings, enhanced bath amenities, and a relaxed seating area ideal for extended Owerri visits.",
    capacityGuests: 2,
    sizeSqm: 36,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 50000,
    amenities: [
      "King bed with plush bedding",
      "Lounge seating alcove",
      "Walk-in rain shower & premium toiletries",
      "High-speed Wi-Fi & smart TV",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 40,
  },
  {
    slug: "platinum",
    name: "Platinum",
    tagline: "Spacious executive quarters crafted for discerning business and weekend guests.",
    description:
      "Blending executive functionality with residential warmth, the Platinum room offers an expansive bedroom, work table, minibar refrigerator, and priority laundry and kitchen service.",
    capacityGuests: 2,
    sizeSqm: 42,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 55000,
    amenities: [
      "Executive king bed",
      "Work desk & lounge seating",
      "In-room refrigerator & tea tray",
      "Priority kitchen & bar service",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 50,
  },
  {
    slug: "prestige-1",
    name: "Prestige 1",
    tagline: "Junior suite living with a separate sitting lounge and curated interior finishes.",
    description:
      "The first of our signature Prestige suites, offering a distinct living area for quiet meetings or evening dining in-room alongside a tranquil king bedroom.",
    capacityGuests: 3,
    sizeSqm: 54,
    bedConfig: "1 King Bed + Lounge",
    ratePerNightNaira: 90000,
    amenities: [
      "Separate living lounge",
      "King bedroom with luxury linens",
      "En-suite bath & walk-in rain shower",
      "In-room dining & minibar setup",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 60,
  },
  {
    slug: "prestige-2",
    name: "Prestige 2",
    tagline: "Expansive luxury suite with private dining nook and executive hospitality.",
    description:
      "Generously laid out for families, VIP guests, or extended stays, Prestige 2 pairs a full sitting parlour and dining nook with a serene master suite and priority desk assistance.",
    capacityGuests: 4,
    sizeSqm: 68,
    bedConfig: "1 Super King Bed + Parlour",
    ratePerNightNaira: 120000,
    amenities: [
      "Full private sitting parlour",
      "Dining nook & dedicated bar corner",
      "Soaking bath & walk-in rain shower",
      "Priority airport transfer coordination",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 70,
  },
  {
    slug: "prestige-3",
    name: "Prestige 3",
    tagline: "Our flagship residence suite with maximum privacy, space, and bespoke service.",
    description:
      "The pinnacle of Brown Sugar Hotel hospitality—an expansive flagship suite featuring a spacious reception lounge, dining area, luxury master bedroom, and dedicated concierge support.",
    capacityGuests: 4,
    sizeSqm: 85,
    bedConfig: "1 Super King Bed + Executive Suite",
    ratePerNightNaira: 150000,
    amenities: [
      "Flagship private lounge & dining area",
      "Super king master bedroom",
      "Luxury bath suite & dual vanity",
      "Priority kitchen, bar & transfer service",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: false,
    sortOrder: 80,
  },
];

/** @deprecated Alias kept for backwards compatibility; use `HOTEL_ROOMS`. */
export const PLACEHOLDER_ROOMS = HOTEL_ROOMS;

export async function seedRooms(db: AppDatabase): Promise<number> {
  let upserted = 0;
  const activeSlugs = HOTEL_ROOMS.map((entry) => entry.slug);

  // Deactivate any legacy placeholder rooms that are no longer part of the confirmed lineup
  await db
    .update(rooms)
    .set({ isActive: false, updatedAt: new Date() })
    .where(and(eq(rooms.isPlaceholder, true), notInArray(rooms.slug, activeSlugs)));

  for (const entry of HOTEL_ROOMS) {
    const existing = await db
      .select({ id: rooms.id })
      .from(rooms)
      .where(eq(rooms.slug, entry.slug))
      .limit(1);

    if (existing[0]) {
      await db
        .update(rooms)
        .set({
          name: entry.name,
          tagline: entry.tagline,
          description: entry.description,
          capacityGuests: entry.capacityGuests,
          sizeSqm: entry.sizeSqm,
          bedConfig: entry.bedConfig,
          ratePerNightNaira: entry.ratePerNightNaira,
          amenities: [...entry.amenities],
          isPlaceholder: entry.isPlaceholder,
          isActive: true,
          sortOrder: entry.sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(rooms.id, existing[0].id));
    } else {
      await db.insert(rooms).values({
        slug: entry.slug,
        name: entry.name,
        tagline: entry.tagline,
        description: entry.description,
        capacityGuests: entry.capacityGuests,
        sizeSqm: entry.sizeSqm,
        bedConfig: entry.bedConfig,
        ratePerNightNaira: entry.ratePerNightNaira,
        amenities: [...entry.amenities],
        isPlaceholder: entry.isPlaceholder,
        isActive: true,
        sortOrder: entry.sortOrder,
      });
    }
    upserted++;
  }

  return upserted;
}

/** Backwards-compatible alias for `seedRooms`. */
export const seedPlaceholderRooms = seedRooms;

export async function getActiveRooms(db: AppDatabase) {
  return await db
    .select()
    .from(rooms)
    .where(eq(rooms.isActive, true))
    .orderBy(asc(rooms.sortOrder), asc(rooms.id));
}
