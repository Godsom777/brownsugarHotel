import { desc, eq } from "drizzle-orm";
import {
  calculateNights,
  type EnquirySubmissionInput,
  formatEnquiryReference,
} from "@/lib/enquiries/schema";
import type { AppDatabase } from "./client";
import { enquiries, type EnquiryStatus, rooms } from "./schema";

export interface CreatedEnquiryRecord {
  id: number;
  referenceCode: string;
  enquiryType: EnquirySubmissionInput["enquiryType"];
  guestName: string;
  roomName: string | null;
  nights: number | null;
  estimatedTotalNaira: number | null;
  createdAt: Date;
}

export async function createEnquiry(
  db: AppDatabase,
  input: EnquirySubmissionInput,
  ipHash: string,
): Promise<CreatedEnquiryRecord> {
  let matchedRoom: { slug: string; name: string; ratePerNightNaira: number } | null = null;

  if (input.roomSlug) {
    const found = await db
      .select({
        slug: rooms.slug,
        name: rooms.name,
        ratePerNightNaira: rooms.ratePerNightNaira,
      })
      .from(rooms)
      .where(eq(rooms.slug, input.roomSlug))
      .limit(1);

    if (found[0]) {
      matchedRoom = found[0];
    }
  }

  const insertedRows = await db
    .insert(enquiries)
    .values({
      enquiryType: input.enquiryType,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      guestPhone: input.guestPhone,
      roomSlug: matchedRoom?.slug ?? null,
      checkInDate: input.checkInDate ?? null,
      checkOutDate: input.checkOutDate ?? null,
      guestsCount: input.guestsCount,
      message: input.message,
      status: "pending",
      ipHash,
    })
    .returning();

  const created = insertedRows[0];
  if (!created) {
    throw new Error("Failed to persist guest enquiry.");
  }

  const nights =
    input.enquiryType === "room" && input.checkInDate && input.checkOutDate
      ? calculateNights(input.checkInDate, input.checkOutDate)
      : null;

  const estimatedTotalNaira = nights && matchedRoom ? nights * matchedRoom.ratePerNightNaira : null;

  return {
    id: created.id,
    referenceCode: formatEnquiryReference(created.id, created.createdAt),
    enquiryType: created.enquiryType,
    guestName: created.guestName,
    roomName: matchedRoom ? matchedRoom.name.replace(" [PLACEHOLDER]", "") : null,
    nights,
    estimatedTotalNaira,
    createdAt: created.createdAt,
  };
}

export async function listEnquiries(
  db: AppDatabase,
  options: { status?: EnquiryStatus; limit?: number } = {},
) {
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);

  if (options.status) {
    return await db
      .select()
      .from(enquiries)
      .where(eq(enquiries.status, options.status))
      .orderBy(desc(enquiries.createdAt))
      .limit(limit);
  }

  return await db.select().from(enquiries).orderBy(desc(enquiries.createdAt)).limit(limit);
}
