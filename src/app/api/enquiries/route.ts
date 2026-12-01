import { type NextRequest, NextResponse } from "next/server";
import { createEnquiry } from "@/lib/db/enquiries";
import { withAppDatabase } from "@/lib/db/runtime";
import { enquirySubmissionSchema } from "@/lib/enquiries/schema";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import {
  createFormToken,
  enquiryRateLimiter,
  extractClientIp,
  hashClientIp,
  verifyFormToken,
  verifySameOriginRequest,
} from "@/lib/security/abuse";

const MAX_BODY_BYTES = 16 * 1024; // 16 KiB cap

function jsonNoStore(body: Record<string, unknown>, status: number, extraHeaders?: HeadersInit) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export async function POST(request: NextRequest) {
  const serverEnv = getServerEnv();
  const clientEnv = getClientEnv();

  // 1. Content-Type guard
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return jsonNoStore(
      { ok: false, error: "Unsupported media type. Expected application/json." },
      415,
    );
  }

  // 2. Same-origin / CSRF origin check
  const allowedOrigins = [clientEnv.NEXT_PUBLIC_APP_URL, request.nextUrl.origin];
  if (!verifySameOriginRequest(request.headers, allowedOrigins)) {
    return jsonNoStore(
      { ok: false, error: "Cross-origin enquiry submission is not permitted." },
      403,
    );
  }

  // 3. Sliding-window rate limit keyed by salted client IP hash
  const clientIp = extractClientIp(request.headers);
  const ipHash = hashClientIp(clientIp, serverEnv.SESSION_SECRET);
  const rate = enquiryRateLimiter.check(
    ipHash,
    serverEnv.RATE_LIMIT_MAX_REQUESTS,
    serverEnv.RATE_LIMIT_WINDOW_SECONDS,
  );

  if (!rate.allowed) {
    return jsonNoStore(
      {
        ok: false,
        error: "Too many enquiry requests. Please wait briefly before trying again.",
      },
      429,
      { "Retry-After": String(rate.retryAfterSeconds) },
    );
  }

  // 4. Bounded body read & JSON parse
  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return jsonNoStore({ ok: false, error: "Unable to read request body." }, 400);
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_BODY_BYTES) {
    return jsonNoStore({ ok: false, error: "Request payload exceeds size limit." }, 413);
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBodyText);
  } catch {
    return jsonNoStore({ ok: false, error: "Malformed JSON payload." }, 400);
  }

  if (!parsedBody || typeof parsedBody !== "object" || Array.isArray(parsedBody)) {
    return jsonNoStore({ ok: false, error: "Invalid request payload structure." }, 400);
  }

  const record = parsedBody as Record<string, unknown>;

  // 5. Honeypot trap check (silently accept without persisting spam)
  if (typeof record.website === "string" && record.website.trim().length > 0) {
    return jsonNoStore(
      {
        ok: true,
        referenceCode: "BSH-RECEIVED",
        message: "Thank you. Your enquiry has been received.",
      },
      202,
    );
  }

  // 6. HMAC form token + human dwell-time check
  const formToken = typeof record.formToken === "string" ? record.formToken : "";
  const tokenResult = verifyFormToken(formToken, serverEnv.CSRF_SECRET);
  if (!tokenResult.ok) {
    if (tokenResult.reason === "too_fast") {
      return jsonNoStore(
        {
          ok: false,
          error: "Please take a moment to review your details before submitting.",
        },
        429,
      );
    }
    if (tokenResult.reason === "expired") {
      return jsonNoStore(
        {
          ok: false,
          error: "Your enquiry form expired. Please refresh the page and try again.",
        },
        400,
      );
    }
    return jsonNoStore(
      {
        ok: false,
        error: "Invalid form verification token. Please refresh the page and try again.",
      },
      403,
    );
  }

  // 7. Strict domain validation via Zod
  const validation = enquirySubmissionSchema.safeParse(record);
  if (!validation.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of validation.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }

    return jsonNoStore(
      {
        ok: false,
        error: "Please correct the highlighted fields and try again.",
        fieldErrors,
      },
      422,
    );
  }

  // 8. Persist to PostgreSQL
  try {
    const { result } = await withAppDatabase((db) => createEnquiry(db, validation.data, ipHash));

    return jsonNoStore(
      {
        ok: true,
        referenceCode: result.referenceCode,
        enquiryType: result.enquiryType,
        guestName: result.guestName,
        roomName: result.roomName,
        nights: result.nights,
        estimatedTotalNaira: result.estimatedTotalNaira,
        nextFormToken: createFormToken(serverEnv.CSRF_SECRET),
      },
      201,
    );
  } catch {
    return jsonNoStore(
      {
        ok: false,
        error:
          "We could not record your enquiry right now. Please try again shortly or call our Egbu reception desk.",
      },
      500,
    );
  }
}
