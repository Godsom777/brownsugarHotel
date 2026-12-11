import { encode } from "uqr";
import { describe, expect, it } from "vitest";
import {
  buildWhatsAppUrl,
  DEFAULT_WHATSAPP_NUMBER,
  formatEnquiryDate,
  formatWhatsAppDisplayNumber,
  formatWhatsAppEnquiryMessage,
  normalizeWhatsAppNumber,
  QR_NOTES_MAX_LENGTH,
} from "@/lib/enquiries/whatsapp";

describe("WhatsApp reservation formatter & QR payload helpers", () => {
  it("normalizes Nigerian local and international WhatsApp numbers", () => {
    expect(normalizeWhatsAppNumber("08088853119")).toBe("2348088853119");
    expect(normalizeWhatsAppNumber("+234 808 885 3119")).toBe("2348088853119");
    expect(normalizeWhatsAppNumber("234-808-885-3119")).toBe("2348088853119");
    expect(normalizeWhatsAppNumber("")).toBe(DEFAULT_WHATSAPP_NUMBER);
    expect(normalizeWhatsAppNumber("123")).toBe(DEFAULT_WHATSAPP_NUMBER);

    expect(formatWhatsAppDisplayNumber("2348088853119")).toBe("08088853119");
    expect(formatWhatsAppDisplayNumber("08088853119")).toBe("08088853119");
    expect(formatWhatsAppDisplayNumber("447911123456")).toBe("+447911123456");
  });

  it("formats ISO dates safely in UTC without timezone drift", () => {
    expect(formatEnquiryDate("2026-12-12")).toBe("Sat, 12 Dec 2026");
    expect(formatEnquiryDate("invalid")).toBeNull();
    expect(formatEnquiryDate(undefined)).toBeNull();
  });

  it("formats a complete Room Stay WhatsApp message with bold labels and no emojis", () => {
    const message = formatWhatsAppEnquiryMessage({
      referenceCode: "BSH-20261211-0007",
      enquiryType: "room",
      guestName: "Chinedu Okafor",
      guestPhone: "+234 803 123 4567",
      guestEmail: "chinedu@example.com",
      roomName: "Deluxe [PLACEHOLDER]",
      roomRatePerNightNaira: 45000,
      checkInDate: "2026-12-12",
      checkOutDate: "2026-12-15",
      nights: 3,
      guestsCount: 2,
      estimatedTotalNaira: 135000,
      message: "Airport pickup from Sam Mbakwe at 4pm.",
    });

    expect(message).toContain("*BROWN SUGAR HOTEL — ROOM STAY ENQUIRY*");
    expect(message).toContain("*Reference:* BSH-20261211-0007");
    expect(message).toContain("Name: Chinedu Okafor");
    expect(message).toContain("Phone: +234 803 123 4567");
    expect(message).toContain("Email: chinedu@example.com");
    expect(message).toContain("Room Tier: Deluxe (₦45,000/night)");
    expect(message).not.toContain("[PLACEHOLDER]");
    expect(message).toContain("Check-in: Sat, 12 Dec 2026");
    expect(message).toContain("Check-out: Tue, 15 Dec 2026");
    expect(message).toContain("Duration: 3 nights");
    expect(message).toContain("Guests: 2");
    expect(message).toContain("Indicative Estimate: ₦135,000");
    expect(message).toContain("*Notes*\nAirport pickup from Sam Mbakwe at 4pm.");
  });

  it("formats Table and Event enquiries cleanly with their relevant fields", () => {
    const diningMsg = formatWhatsAppEnquiryMessage({
      referenceCode: "BSH-20261211-0008",
      enquiryType: "dining",
      guestName: "Adaeze Nwosu",
      guestPhone: "08030000000",
      guestEmail: "adaeze@example.com",
      checkInDate: "2026-12-14",
      guestsCount: 4,
      message: "",
    });

    expect(diningMsg).toContain("*BROWN SUGAR HOTEL — TABLE RESERVATION*");
    expect(diningMsg).toContain("*Dining Details*");
    expect(diningMsg).toContain("Preferred Date: Mon, 14 Dec 2026");
    expect(diningMsg).toContain("Guests: 4");
    expect(diningMsg).not.toContain("*Notes*");

    const eventMsg = formatWhatsAppEnquiryMessage({
      referenceCode: "BSH-20261211-0009",
      enquiryType: "event",
      guestName: "Emeka Obi",
      guestPhone: "08090001111",
      guestEmail: "emeka@example.com",
      checkInDate: "2026-12-20",
      guestsCount: 60,
      message: "Private courtyard dinner reception.",
    });

    expect(eventMsg).toContain("*BROWN SUGAR HOTEL — EVENT ENQUIRY*");
    expect(eventMsg).toContain("*Event Details*");
    expect(eventMsg).toContain("Expected Guests: 60");
    expect(eventMsg).toContain("Private courtyard dinner reception.");
  });

  it("trims long notes in QR payloads while preserving full message for direct links", () => {
    const longNote = "Please prepare a quiet courtyard suite with airport transfer. ".repeat(20);
    const details = {
      referenceCode: "BSH-20261211-0010",
      enquiryType: "room" as const,
      guestName: "Ngozi Eze",
      guestPhone: "+234 805 111 2222",
      guestEmail: "ngozi@example.com",
      roomName: "Prestige 3",
      roomRatePerNightNaira: 90000,
      checkInDate: "2026-12-12",
      checkOutDate: "2026-12-13",
      nights: 1,
      guestsCount: 2,
      estimatedTotalNaira: 90000,
      message: longNote,
    };

    const fullMessage = formatWhatsAppEnquiryMessage(details);
    const qrMessage = formatWhatsAppEnquiryMessage(details, {
      maxNotesLength: QR_NOTES_MAX_LENGTH,
    });

    expect(fullMessage).toContain(longNote.trim());
    expect(qrMessage.length).toBeLessThan(fullMessage.length);
    expect(qrMessage).toContain("(full note saved under ref BSH-20261211-0010)");

    const qrUrl = buildWhatsAppUrl(qrMessage, "08088853119");
    expect(qrUrl.startsWith("https://wa.me/2348088853119?text=")).toBe(true);
    expect(decodeURIComponent(qrUrl.split("?text=")[1] ?? "")).toBe(qrMessage);

    // Ensure QR encodes cleanly with moderate error correction & reasonable module density
    const qr = encode(qrUrl, { ecc: "M", border: 4 });
    expect(qr.size).toBeGreaterThan(21);
    expect(qr.version).toBeLessThanOrEqual(25);
  });
});
