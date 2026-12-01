import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import {
  extractClientIp,
  hashClientIp,
  SlidingWindowRateLimiter,
  verifySameOriginRequest,
} from "@/lib/security/abuse";

const vitalsRateLimiter = new SlidingWindowRateLimiter();

const vitalMetricSchema = z.object({
  metric: z.enum(["LCP", "CLS", "INP", "TTFB"]),
  value: z.number().finite().min(0).max(60_000),
  rating: z.enum(["good", "needs-improvement", "poor"]),
  path: z.string().trim().min(1).max(120).startsWith("/"),
});

export async function POST(request: NextRequest) {
  const clientEnv = getClientEnv();
  const serverEnv = getServerEnv();

  const allowedOrigins = [clientEnv.NEXT_PUBLIC_APP_URL, request.nextUrl.origin];
  if (!verifySameOriginRequest(request.headers, allowedOrigins)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const ipHash = hashClientIp(extractClientIp(request.headers), serverEnv.SESSION_SECRET);
  const rate = vitalsRateLimiter.check(ipHash, 60, 60);
  if (!rate.allowed) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = vitalMetricSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 422 });
  }

  // Emit structured JSON metric log (zero PII) for production log drains / monitoring
  if (process.env.NODE_ENV === "production") {
    console.info(
      JSON.stringify({
        event: "web_vital",
        metric: parsed.data.metric,
        value: Number(parsed.data.value.toFixed(3)),
        rating: parsed.data.rating,
        path: parsed.data.path,
        ts: new Date().toISOString(),
      }),
    );
  }

  return NextResponse.json({ ok: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
