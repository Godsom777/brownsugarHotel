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
 * (Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri).
 */
export const HOTEL_ROOMS: readonly RoomSeedEntry[] = [
  {
    slug: "exclusive",
    name: "Exclusive",
    tagline: "Simple, quiet comfort for a smooth night in Owerri.",
    description:
      "Clean, quiet, and comfortable—everything you need for an easy overnight stay off Egbu-Naze Road.",
    capacityGuests: 2,
    sizeSqm: 24,
    bedConfig: "1 Queen Bed",
    ratePerNightNaira: 35000,
    amenities: [
      "Queen bed & fresh cotton linens",
      "Walk-in rain shower",
      "Fast Wi-Fi",
      "Smart TV",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 10,
  },
  {
    slug: "premium",
    name: "Premium",
    tagline: "Extra floor space with a proper desk for work.",
    description:
      "More room to stretch out, with a quiet desk for work trips and direct room service from the kitchen.",
    capacityGuests: 2,
    sizeSqm: 28,
    bedConfig: "1 Queen Bed",
    ratePerNightNaira: 40000,
    amenities: [
      "Queen bed & fresh cotton linens",
      "Work desk",
      "Walk-in rain shower",
      "Fast Wi-Fi",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 20,
  },
  {
    slug: "deluxe",
    name: "Deluxe",
    tagline: "King bed, natural light, and room to unwind.",
    description:
      "A spacious king room with a cozy seating corner, minibar access, and 24-hour room service.",
    capacityGuests: 2,
    sizeSqm: 32,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 45000,
    amenities: [
      "King bed",
      "Seating corner & desk",
      "Walk-in rain shower",
      "24-hour room service",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 30,
  },
  {
    slug: "superior",
    name: "Superior",
    tagline: "Extra space and quiet lounge seating for longer stays.",
    description:
      "More breathing room, quiet windows, upgraded bath essentials, and a comfortable lounge area.",
    capacityGuests: 2,
    sizeSqm: 36,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 50000,
    amenities: [
      "King bed & plush bedding",
      "Lounge seating",
      "Walk-in rain shower & toiletries",
      "Fast Wi-Fi & smart TV",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 40,
  },
  {
    slug: "platinum",
    name: "Platinum",
    tagline: "Spacious executive room with fridge and priority service.",
    description:
      "Generous bedroom space with a work table, in-room fridge, and priority laundry and kitchen service.",
    capacityGuests: 2,
    sizeSqm: 42,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 55000,
    amenities: [
      "Executive king bed",
      "Work desk & lounge seating",
      "In-room fridge & tea tray",
      "Priority kitchen & bar service",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 50,
  },
  {
    slug: "prestige-1",
    name: "Prestige 1",
    tagline: "A one-bedroom apartment with a king bedroom and separate sitting lounge.",
    description:
      "A one-bedroom apartment pairing a quiet king bedroom with a separate sitting lounge—ideal for hosting a quick meeting or dinner in.",
    capacityGuests: 3,
    sizeSqm: 54,
    bedConfig: "1-Bedroom Apartment",
    ratePerNightNaira: 90000,
    amenities: [
      "Separate living lounge",
      "King bedroom",
      "En-suite bath & rain shower",
      "In-room dining & minibar",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 60,
  },
  {
    slug: "prestige-2",
    name: "Prestige 2",
    tagline: "Full sitting parlour, dining area, and master bedroom.",
    description:
      "Built for families, VIP stays, or longer visits—complete with a full parlour, dining nook, and soaking tub.",
    capacityGuests: 4,
    sizeSqm: 68,
    bedConfig: "1 Super King Bed + Parlour",
    ratePerNightNaira: 120000,
    amenities: [
      "Private sitting parlour",
      "Dining nook & bar corner",
      "Soaking tub & rain shower",
      "Airport pickup coordination",
      "24-hour power & AC",
    ],
    isPlaceholder: false,
    sortOrder: 70,
  },
  {
    slug: "prestige-3",
    name: "Prestige 3",
    tagline: "Our two-bedroom apartment, with maximum space and privacy.",
    description:
      "A two-bedroom apartment with a private lounge, dining area, and dedicated front-desk support throughout your stay.",
    capacityGuests: 4,
    sizeSqm: 85,
    bedConfig: "2-Bedroom Apartment",
    ratePerNightNaira: 150000,
    amenities: [
      "Private lounge & dining area",
      "Two bedrooms",
      "Dual-vanity bath suite",
      "Priority kitchen, bar & transfers",
      "24-hour power & AC",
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
