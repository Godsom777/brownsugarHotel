import { asc, eq } from "drizzle-orm";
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
 * Marked placeholder boutique room tiers for Brown Sugar Hotel (Egbu, Owerri North, Imo State).
 * Replace with final confirmed room names and nightly ₦ tariffs when ready.
 */
export const PLACEHOLDER_ROOMS: readonly RoomSeedEntry[] = [
  {
    slug: "courtyard-classic",
    name: "Courtyard Classic [PLACEHOLDER]",
    tagline: "Quiet garden-facing sanctuary with warm timber joinery and morning light.",
    description:
      "Overlooking the internal Egbu courtyard, the Courtyard Classic pairs crisp high-thread-count cotton linen with bespoke Nigerian hardwood furniture, rain shower, and a dedicated reading corner.",
    capacityGuests: 2,
    sizeSqm: 28,
    bedConfig: "1 Queen Bed",
    ratePerNightNaira: 65000,
    amenities: [
      "Courtyard view",
      "Walk-in rain shower",
      "High-speed Wi-Fi",
      "Artisanal tea & coffee tray",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: true,
    sortOrder: 10,
  },
  {
    slug: "executive-deluxe",
    name: "Executive Deluxe [PLACEHOLDER]",
    tagline: "Generous proportion with a solid teak writing desk and lounge alcove.",
    description:
      "Designed for unhurried stays in Owerri North, featuring acoustic glazing, custom terrazzo bath finishes, and a lounge seating nook.",
    capacityGuests: 2,
    sizeSqm: 36,
    bedConfig: "1 King Bed",
    ratePerNightNaira: 95000,
    amenities: [
      "King bed with organic cotton linens",
      "Teak work desk",
      "Walk-in rain shower",
      "Complimentary morning table breakfast",
      "24-hour backup power & climate control",
    ],
    isPlaceholder: true,
    sortOrder: 20,
  },
  {
    slug: "caramel-junior-suite",
    name: "Caramel Junior Suite [PLACEHOLDER]",
    tagline: "Open-plan living room, deep soaking tub, and curated local ceramic craft.",
    description:
      "Warm plaster walls, hand-woven textiles, and a semi-private sitting area ideal for longer stays or quiet evening dining in-room.",
    capacityGuests: 3,
    sizeSqm: 48,
    bedConfig: "1 King Bed + Daybed",
    ratePerNightNaira: 135000,
    amenities: [
      "Separate lounge zone",
      "Soaking tub & rain shower",
      "Espresso machine & minibar",
      "Complimentary morning table breakfast",
      "Late check-out subject to availability",
    ],
    isPlaceholder: true,
    sortOrder: 30,
  },
  {
    slug: "brown-sugar-suite",
    name: "The Brown Sugar Suite [PLACEHOLDER]",
    tagline:
      "Our flagship top-floor residence with private terrace, dining table for four, and bespoke bar.",
    description:
      "An expansive private residence in Egbu, Owerri North—featuring a four-poster hardwood king bed, private dining room, shaded outdoor terrace, and priority kitchen service.",
    capacityGuests: 4,
    sizeSqm: 72,
    bedConfig: "1 Super King Bed",
    ratePerNightNaira: 210000,
    amenities: [
      "Private shaded terrace",
      "Four-seat dining table & private bar",
      "Freestanding soaking bath & dual vanity",
      "Priority airport/Owerri transfer coordination",
      "Complimentary breakfast & welcome cocktail tray",
    ],
    isPlaceholder: true,
    sortOrder: 40,
  },
];

export async function seedPlaceholderRooms(db: AppDatabase): Promise<number> {
  let upserted = 0;

  for (const entry of PLACEHOLDER_ROOMS) {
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

export async function getActiveRooms(db: AppDatabase) {
  return await db
    .select()
    .from(rooms)
    .where(eq(rooms.isActive, true))
    .orderBy(asc(rooms.sortOrder), asc(rooms.id));
}
