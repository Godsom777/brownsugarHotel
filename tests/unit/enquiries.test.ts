import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createInMemoryDatabase, type ManagedDatabase } from "@/lib/db/client";
import { createEnquiry, listEnquiries } from "@/lib/db/enquiries";
import { runMigrations } from "@/lib/db/migrate";
import { seedPlaceholderRooms } from "@/lib/db/seed-rooms";
import { calculateNights, enquirySubmissionSchema, getTodayIsoWat } from "@/lib/enquiries/schema";
import {
  createFormToken,
  hashClientIp,
  SlidingWindowRateLimiter,
  verifyFormToken,
  verifySameOriginRequest,
} from "@/lib/security/abuse";

const TEST_SECRET = "test-csrf-secret-key-minimum-32-characters-long-001";

describe("Phase 4 abuse protection, enquiry validation & persistence", () => {
  it("validates HMAC form tokens and blocks tampered, expired, or bot-fast submissions", () => {
    const issuedAt = 1_700_000_000_000;
    const token = createFormToken(TEST_SECRET, issuedAt);

    // Sub-second bot submission blocked
    expect(verifyFormToken(token, TEST_SECRET, { nowMs: issuedAt + 400 })).toEqual({
      ok: false,
      reason: "too_fast",
    });

    // Human dwell time (>= 1.8s) accepted
    const valid = verifyFormToken(token, TEST_SECRET, { nowMs: issuedAt + 5_000 });
    expect(valid).toEqual({ ok: true, dwellMs: 5_000 });

    // Expired token (> 2 hours) rejected
    expect(verifyFormToken(token, TEST_SECRET, { nowMs: issuedAt + 3 * 60 * 60 * 1000 })).toEqual({
      ok: false,
      reason: "expired",
    });

    // Tampered token rejected
    expect(verifyFormToken(`${token}tampered`, TEST_SECRET, { nowMs: issuedAt + 5_000 })).toEqual({
      ok: false,
      reason: "invalid_signature",
    });
  });

  it("enforces sliding-window rate limiting and computes Retry-After", () => {
    const limiter = new SlidingWindowRateLimiter();
    const t0 = 1_700_000_000_000;

    expect(limiter.check("ip-hash-1", 2, 60, t0).allowed).toBe(true);
    expect(limiter.check("ip-hash-1", 2, 60, t0 + 10_000).allowed).toBe(true);

    const blocked = limiter.check("ip-hash-1", 2, 60, t0 + 20_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(40);

    // Window slides past t0
    expect(limiter.check("ip-hash-1", 2, 60, t0 + 61_000).allowed).toBe(true);
  });

  it("validates same-origin headers and produces salted IP hashes", () => {
    const allowed = ["https://brownsugarhotel.com", "http://localhost:3000"];

    const goodHeaders = new Headers({
      origin: "https://brownsugarhotel.com",
      "sec-fetch-site": "same-origin",
    });
    expect(verifySameOriginRequest(goodHeaders, allowed)).toBe(true);

    const evilHeaders = new Headers({
      origin: "https://attacker.example",
      "sec-fetch-site": "cross-site",
    });
    expect(verifySameOriginRequest(evilHeaders, allowed)).toBe(false);

    const ipHash = hashClientIp("102.89.10.42", TEST_SECRET);
    expect(ipHash).toHaveLength(64);
    expect(ipHash).not.toContain("102.89.10.42");
  });

  it("validates room stay date bounds and rejects invalid check-out ranges", () => {
    const today = new Date();
    const checkIn = getTodayIsoWat(new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000));
    const checkOut = getTodayIsoWat(new Date(today.getTime() + 5 * 24 * 60 * 60 * 1000));

    expect(calculateNights(checkIn, checkOut)).toBe(3);

    const ok = enquirySubmissionSchema.safeParse({
      enquiryType: "room",
      guestName: "Adaeze Nwosu",
      guestEmail: "adaeze@example.com",
      guestPhone: "+234 803 123 4567",
      roomSlug: "caramel-junior-suite",
      checkInDate: checkIn,
      checkOutDate: checkOut,
      guestsCount: 2,
      message: "Late check-in from Sam Mbakwe Airport.",
    });
    expect(ok.success).toBe(true);

    const badDates = enquirySubmissionSchema.safeParse({
      enquiryType: "room",
      guestName: "Adaeze Nwosu",
      guestEmail: "adaeze@example.com",
      guestPhone: "+234 803 123 4567",
      roomSlug: "caramel-junior-suite",
      checkInDate: checkOut,
      checkOutDate: checkIn,
      guestsCount: 2,
    });
    expect(badDates.success).toBe(false);
  });

  describe("PostgreSQL enquiry persistence", () => {
    let managed: ManagedDatabase;

    beforeEach(async () => {
      managed = await createInMemoryDatabase();
      await runMigrations(managed);
      await seedPlaceholderRooms(managed.db);
    });

    afterEach(async () => {
      await managed.close();
    });

    it("persists a room enquiry, calculates indicative Naira estimate, and lists enquiries", async () => {
      const today = new Date();
      const checkIn = getTodayIsoWat(new Date(today.getTime() + 24 * 60 * 60 * 1000));
      const checkOut = getTodayIsoWat(new Date(today.getTime() + 4 * 24 * 60 * 60 * 1000));

      const validated = enquirySubmissionSchema.parse({
        enquiryType: "room",
        guestName: "Chinedu Okafor",
        guestEmail: "chinedu@example.com",
        guestPhone: "+234 809 555 0192",
        roomSlug: "executive-deluxe",
        checkInDate: checkIn,
        checkOutDate: checkOut,
        guestsCount: 2,
        message: "Quiet courtyard room preferred.",
      });

      const ipHash = hashClientIp("102.89.10.42", TEST_SECRET);
      const created = await createEnquiry(managed.db, validated, ipHash);

      expect(created.referenceCode).toMatch(/^BSH-\d{8}-\d{4}$/);
      expect(created.roomName).toBe("Executive Deluxe");
      expect(created.nights).toBe(3);
      expect(created.estimatedTotalNaira).toBe(285000);

      const rows = await listEnquiries(managed.db, { status: "pending" });
      expect(rows).toHaveLength(1);
      expect(rows[0]?.guestName).toBe("Chinedu Okafor");
      expect(rows[0]?.ipHash).toBe(ipHash);
    });
  });
});
