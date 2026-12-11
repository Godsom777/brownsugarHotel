import type { EnquiryType } from "@/lib/db/schema";
import { formatNaira } from "@/lib/utils/format";

export const DEFAULT_WHATSAPP_NUMBER = "2348088853119";
export const DEFAULT_WHATSAPP_DISPLAY = "08088853119";
export const QR_NOTES_MAX_LENGTH = 250;

const DATE_DISPLAY_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export interface WhatsAppEnquiryDetails {
  referenceCode: string;
  enquiryType: EnquiryType;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  roomName?: string | null;
  roomRatePerNightNaira?: number | null;
  checkInDate?: string | null;
  checkOutDate?: string | null;
  nights?: number | null;
  guestsCount: number;
  estimatedTotalNaira?: number | null;
  message?: string | null;
}

export interface FormatWhatsAppMessageOptions {
  /** Optional character limit for the Notes section (used to keep QR codes scannable). */
  maxNotesLength?: number;
}

/**
 * Normalizes a Nigerian local or international phone number into WhatsApp's
 * international digits-only E.164 format (e.g. "08088853119" -> "2348088853119").
 */
export function normalizeWhatsAppNumber(raw?: string | null): string {
  const digits = (raw ?? "").replace(/\D/g, "");
  if (!digits) {
    return DEFAULT_WHATSAPP_NUMBER;
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `234${digits.slice(1)}`;
  }
  if (digits.length >= 7 && digits.length <= 15) {
    return digits;
  }
  return DEFAULT_WHATSAPP_NUMBER;
}

/**
 * Formats a normalized WhatsApp number for readable display on the UI
 * (e.g. "2348088853119" -> "08088853119").
 */
export function formatWhatsAppDisplayNumber(raw?: string | null): string {
  const normalized = normalizeWhatsAppNumber(raw);
  if (normalized.length === 13 && normalized.startsWith("234")) {
    return `0${normalized.slice(3)}`;
  }
  return `+${normalized}`;
}

/**
 * Formats a YYYY-MM-DD ISO date string into an unambiguous human-readable date
 * in UTC (e.g. "2026-12-12" -> "Sat, 12 Dec 2026").
 */
export function formatEnquiryDate(isoDate?: string | null): string | null {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return DATE_DISPLAY_FORMATTER.format(parsed);
}

function cleanRoomName(name: string): string {
  return name.replace(/\s*\[PLACEHOLDER\]\s*/gi, "").trim();
}

function getHeaderTitle(enquiryType: EnquiryType): string {
  switch (enquiryType) {
    case "room":
      return "*BROWN SUGAR HOTEL — ROOM STAY ENQUIRY*";
    case "dining":
      return "*BROWN SUGAR HOTEL — TABLE RESERVATION*";
    case "event":
      return "*BROWN SUGAR HOTEL — EVENT ENQUIRY*";
  }
}

function trimNotesForQr(notes: string, maxLength: number, referenceCode: string): string {
  if (notes.length <= maxLength) {
    return notes;
  }
  const slice = notes.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(" ");
  const boundary = lastSpace > Math.floor(maxLength * 0.65) ? slice.slice(0, lastSpace) : slice;
  return `${boundary.trimEnd()}… (full note saved under ref ${referenceCode})`;
}

/**
 * Formats a submitted reservation/enquiry into a clean, WhatsApp-markdown
 * structured message with bold labels and no emojis.
 */
export function formatWhatsAppEnquiryMessage(
  details: WhatsAppEnquiryDetails,
  options: FormatWhatsAppMessageOptions = {},
): string {
  const lines: string[] = [
    getHeaderTitle(details.enquiryType),
    `*Reference:* ${details.referenceCode}`,
    "",
    "*Guest Details*",
    `Name: ${details.guestName.trim()}`,
    `Phone: ${details.guestPhone.trim()}`,
    `Email: ${details.guestEmail.trim()}`,
    "",
  ];

  if (details.enquiryType === "room") {
    lines.push("*Reservation Details*");
    if (details.roomName) {
      const displayRoom = cleanRoomName(details.roomName);
      const rateSuffix =
        typeof details.roomRatePerNightNaira === "number" && details.roomRatePerNightNaira > 0
          ? ` (${formatNaira(details.roomRatePerNightNaira)}/night)`
          : "";
      lines.push(`Room Tier: ${displayRoom}${rateSuffix}`);
    }

    const formattedCheckIn = formatEnquiryDate(details.checkInDate);
    if (formattedCheckIn) {
      lines.push(`Check-in: ${formattedCheckIn}`);
    }

    const formattedCheckOut = formatEnquiryDate(details.checkOutDate);
    if (formattedCheckOut) {
      lines.push(`Check-out: ${formattedCheckOut}`);
    }

    if (typeof details.nights === "number" && details.nights > 0) {
      lines.push(`Duration: ${details.nights} ${details.nights === 1 ? "night" : "nights"}`);
    }

    lines.push(`Guests: ${details.guestsCount}`);

    if (typeof details.estimatedTotalNaira === "number" && details.estimatedTotalNaira > 0) {
      lines.push(`Indicative Estimate: ${formatNaira(details.estimatedTotalNaira)}`);
    }
  } else if (details.enquiryType === "dining") {
    lines.push("*Dining Details*");
    const formattedDate = formatEnquiryDate(details.checkInDate);
    if (formattedDate) {
      lines.push(`Preferred Date: ${formattedDate}`);
    }
    lines.push(`Guests: ${details.guestsCount}`);
  } else {
    lines.push("*Event Details*");
    const formattedDate = formatEnquiryDate(details.checkInDate);
    if (formattedDate) {
      lines.push(`Preferred Date: ${formattedDate}`);
    }
    lines.push(`Expected Guests: ${details.guestsCount}`);
  }

  const trimmedNotes = (details.message ?? "").trim();
  if (trimmedNotes.length > 0) {
    const renderedNotes =
      typeof options.maxNotesLength === "number" && options.maxNotesLength > 0
        ? trimNotesForQr(trimmedNotes, options.maxNotesLength, details.referenceCode)
        : trimmedNotes;

    lines.push("", "*Notes*", renderedNotes);
  }

  return lines.join("\n");
}

/**
 * Builds the official WhatsApp click-to-chat URL carrying the pre-filled message.
 */
export function buildWhatsAppUrl(message: string, phoneNumber?: string | null): string {
  const normalized = normalizeWhatsAppNumber(phoneNumber);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Detects whether the current browser is a mobile handset (phone) where
 * WhatsApp should launch directly, versus a laptop, desktop, or tablet
 * where an onsite scannable QR code should be presented.
 */
export function isMobileHandsetDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }

  const navWithUaData = navigator as Navigator & {
    userAgentData?: { mobile?: boolean };
  };

  if (typeof navWithUaData.userAgentData?.mobile === "boolean") {
    return navWithUaData.userAgentData.mobile;
  }

  const ua = navigator.userAgent ?? "";
  // Phones match explicit handset tokens; tablets (e.g. iPad) and desktop UAs return false
  if (/iPhone|iPod|IEMobile|Opera Mini|BlackBerry|Windows Phone/i.test(ua)) {
    return true;
  }

  if (/Android/i.test(ua) && /Mobile/i.test(ua)) {
    return true;
  }

  return false;
}
