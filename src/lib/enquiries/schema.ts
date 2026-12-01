import { z } from "zod";

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_PATTERN = /^[+\d][\d\s().-]{6,24}$/;

export function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}

export function getTodayIsoWat(now = new Date()): string {
  // Africa/Lagos (WAT) is UTC+1 year-round (no DST)
  const watMs = now.getTime() + 60 * 60 * 1000;
  return new Date(watMs).toISOString().slice(0, 10);
}

export function calculateNights(checkInDate: string, checkOutDate: string): number {
  const start = Date.parse(`${checkInDate}T00:00:00Z`);
  const end = Date.parse(`${checkOutDate}T00:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    return 0;
  }
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

export function formatEnquiryReference(id: number, createdAt = new Date()): string {
  const datePart = createdAt.toISOString().slice(0, 10).replace(/-/g, "");
  return `BSH-${datePart}-${String(id).padStart(4, "0")}`;
}

export const enquirySubmissionSchema = z
  .object({
    enquiryType: z.enum(["room", "dining", "event"]),
    guestName: z
      .string()
      .transform(stripControlChars)
      .pipe(
        z
          .string()
          .min(2, "Please enter your full name (at least 2 characters).")
          .max(160, "Name must be 160 characters or fewer."),
      ),
    guestEmail: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(
        z.email({ error: "Please enter a valid email address." }).max(254, "Email is too long."),
      ),
    guestPhone: z
      .string()
      .transform(stripControlChars)
      .pipe(
        z
          .string()
          .regex(PHONE_PATTERN, "Please enter a valid Nigerian or international phone number."),
      ),
    roomSlug: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((val) => (val ? val : undefined)),
    checkInDate: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val ? val : undefined)),
    checkOutDate: z
      .string()
      .trim()
      .optional()
      .transform((val) => (val ? val : undefined)),
    guestsCount: z.coerce
      .number()
      .int("Guest count must be a whole number.")
      .min(1, "At least 1 guest is required.")
      .max(120, "For gatherings over 120 guests, please contact our events desk directly."),
    message: z
      .string()
      .optional()
      .default("")
      .transform(stripControlChars)
      .pipe(z.string().max(1500, "Notes must be 1,500 characters or fewer.")),
  })
  .superRefine((data, ctx) => {
    const todayIso = getTodayIsoWat();

    if (data.enquiryType === "room") {
      if (!data.checkInDate || !ISO_DATE_PATTERN.test(data.checkInDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["checkInDate"],
          message: "Please select a valid check-in date.",
        });
      } else if (data.checkInDate < todayIso) {
        ctx.addIssue({
          code: "custom",
          path: ["checkInDate"],
          message: "Check-in date cannot be in the past.",
        });
      }

      if (!data.checkOutDate || !ISO_DATE_PATTERN.test(data.checkOutDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["checkOutDate"],
          message: "Please select a valid check-out date.",
        });
      }

      if (
        data.checkInDate &&
        data.checkOutDate &&
        ISO_DATE_PATTERN.test(data.checkInDate) &&
        ISO_DATE_PATTERN.test(data.checkOutDate)
      ) {
        const nights = calculateNights(data.checkInDate, data.checkOutDate);
        if (nights < 1) {
          ctx.addIssue({
            code: "custom",
            path: ["checkOutDate"],
            message: "Check-out date must be at least one night after check-in.",
          });
        } else if (nights > 60) {
          ctx.addIssue({
            code: "custom",
            path: ["checkOutDate"],
            message:
              "Online stay requests are capped at 60 nights; contact reception for extended stays.",
          });
        }
      }

      if (data.guestsCount > 8) {
        ctx.addIssue({
          code: "custom",
          path: ["guestsCount"],
          message:
            "Single room enquiries support up to 8 guests; switch to Private Event for larger groups.",
        });
      }
    }

    if (data.enquiryType === "dining") {
      if (data.checkInDate && !ISO_DATE_PATTERN.test(data.checkInDate)) {
        ctx.addIssue({
          code: "custom",
          path: ["checkInDate"],
          message: "Preferred dining date must use YYYY-MM-DD format.",
        });
      }
      if (data.guestsCount > 30) {
        ctx.addIssue({
          code: "custom",
          path: ["guestsCount"],
          message: "Tables above 30 guests should be booked under Private Event.",
        });
      }
    }
  });

export type EnquirySubmissionInput = z.infer<typeof enquirySubmissionSchema>;
