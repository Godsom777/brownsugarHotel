import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const MIN_HUMAN_DWELL_MS = 1_800; // Rejects instant headless bot submissions (< 1.8s)
const MAX_TOKEN_AGE_MS = 2 * 60 * 60 * 1000; // 2 hours

/**
 * Generates an HMAC-SHA256 signed form token embedding issuance time and random nonce.
 * Protects against CSRF and sub-second automated bot submissions without third-party CAPTCHAs.
 */
export function createFormToken(secret: string, nowMs = Date.now()): string {
  const nonce = randomBytes(12).toString("base64url");
  const payload = `${nowMs}.${nonce}`;
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export type FormTokenVerification =
  | { ok: true; dwellMs: number }
  | { ok: false; reason: "malformed" | "invalid_signature" | "expired" | "too_fast" };

export function verifyFormToken(
  token: string,
  secret: string,
  options: { nowMs?: number; minDwellMs?: number; maxAgeMs?: number } = {},
): FormTokenVerification {
  const nowMs = options.nowMs ?? Date.now();
  const minDwellMs = options.minDwellMs ?? MIN_HUMAN_DWELL_MS;
  const maxAgeMs = options.maxAgeMs ?? MAX_TOKEN_AGE_MS;

  const parts = token.split(".");
  if (parts.length !== 3) {
    return { ok: false, reason: "malformed" };
  }

  const [issuedAtRaw, nonce, providedSig] = parts;
  if (!issuedAtRaw || !nonce || !providedSig) {
    return { ok: false, reason: "malformed" };
  }

  const issuedAt = Number(issuedAtRaw);
  if (!Number.isInteger(issuedAt) || issuedAt <= 0) {
    return { ok: false, reason: "malformed" };
  }

  const expectedSig = createHmac("sha256", secret)
    .update(`${issuedAtRaw}.${nonce}`)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return { ok: false, reason: "invalid_signature" };
  }

  const dwellMs = nowMs - issuedAt;
  if (dwellMs < minDwellMs) {
    return { ok: false, reason: "too_fast" };
  }
  if (dwellMs > maxAgeMs) {
    return { ok: false, reason: "expired" };
  }

  return { ok: true, dwellMs };
}

/**
 * Privacy-preserving salted SHA-256 IP hash (never persist raw guest IPs).
 */
export function hashClientIp(rawIp: string, secret: string): string {
  const normalized = rawIp.trim() || "unknown";
  return createHash("sha256").update(`${secret}:${normalized}`).digest("hex");
}

/**
 * Extracts best-effort client IP from standard proxy headers.
 */
export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return headers.get("x-real-ip")?.trim() || "127.0.0.1";
}

/**
 * Verifies Origin / Referer header matches the expected application origin on mutating requests.
 */
export function verifySameOriginRequest(
  requestHeaders: Headers,
  allowedOrigins: string[],
): boolean {
  const originHeader = requestHeaders.get("origin");
  const refererHeader = requestHeaders.get("referer");
  const secFetchSite = requestHeaders.get("sec-fetch-site");

  if (secFetchSite && secFetchSite !== "same-origin" && secFetchSite !== "none") {
    return false;
  }

  const normalizedAllowed = new Set(
    allowedOrigins
      .map((url) => {
        try {
          return new URL(url).origin;
        } catch {
          return null;
        }
      })
      .filter((o): o is string => Boolean(o)),
  );

  if (originHeader) {
    return normalizedAllowed.has(originHeader);
  }

  if (refererHeader) {
    try {
      return normalizedAllowed.has(new URL(refererHeader).origin);
    } catch {
      return false;
    }
  }

  return false;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * In-memory sliding-window rate limiter keyed by salted client IP hash.
 */
export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, number[]>();

  check(
    key: string,
    maxRequests: number,
    windowSeconds: number,
    nowMs = Date.now(),
  ): RateLimitResult {
    const windowMs = windowSeconds * 1000;
    const cutoff = nowMs - windowMs;
    const existing = this.buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      const oldest = recent[0] ?? nowMs;
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - nowMs) / 1000));
      this.buckets.set(key, recent);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds,
      };
    }

    recent.push(nowMs);
    this.buckets.set(key, recent);

    // Opportunistic sweep to keep memory bounded
    if (this.buckets.size > 5_000) {
      for (const [bucketKey, timestamps] of this.buckets.entries()) {
        const active = timestamps.filter((ts) => ts > cutoff);
        if (active.length === 0) {
          this.buckets.delete(bucketKey);
        } else {
          this.buckets.set(bucketKey, active);
        }
      }
    }

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }

  reset(): void {
    this.buckets.clear();
  }
}

export const enquiryRateLimiter = new SlidingWindowRateLimiter();
