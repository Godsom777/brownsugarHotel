import { NextResponse } from "next/server";
import { z } from "zod";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import {
  calculateHaversineKm,
  estimateFallbackRoute,
  formatDistanceKm,
  formatDurationMinutes,
  type GeoPoint,
  type RouteEstimateResult,
} from "@/lib/location/hotel-location";
import {
  extractClientIp,
  hashClientIp,
  SlidingWindowRateLimiter,
  verifySameOriginRequest,
} from "@/lib/security/abuse";

export const runtime = "nodejs";

const directionsRequestSchema = z.object({
  originLat: z.number().finite().min(-90).max(90),
  originLng: z.number().finite().min(-180).max(180),
});

const osrmResponseSchema = z.object({
  code: z.string(),
  routes: z
    .array(
      z.object({
        distance: z.number().nonnegative(),
        duration: z.number().nonnegative(),
      }),
    )
    .optional(),
});

const OSRM_TIMEOUT_MS = 3_500;
const MAX_OSRM_STRAIGHT_LINE_KM = 1_200;

export const directionsRateLimiter = new SlidingWindowRateLimiter();

export async function resolveDrivingEstimate(
  origin: GeoPoint,
  destination: GeoPoint,
  fetchImpl: typeof fetch = fetch,
): Promise<RouteEstimateResult> {
  const straightLineKm = calculateHaversineKm(origin, destination);
  if (straightLineKm > MAX_OSRM_STRAIGHT_LINE_KM) {
    return estimateFallbackRoute(origin, destination);
  }

  const osrmUrl =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${origin.lng.toFixed(6)},${origin.lat.toFixed(6)};` +
    `${destination.lng.toFixed(6)},${destination.lat.toFixed(6)}` +
    `?overview=false`;

  try {
    const response = await fetchImpl(osrmUrl, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "BrownSugarHotel/1.0 (+https://brownsugarhotel.com)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(OSRM_TIMEOUT_MS),
    });

    if (!response.ok) {
      return estimateFallbackRoute(origin, destination);
    }

    const json: unknown = await response.json();
    const parsed = osrmResponseSchema.safeParse(json);
    const primaryRoute = parsed.success ? parsed.data.routes?.[0] : undefined;

    if (!parsed.success || parsed.data.code !== "Ok" || !primaryRoute) {
      return estimateFallbackRoute(origin, destination);
    }

    const distanceKm = Math.max(0.05, primaryRoute.distance / 1000);
    const durationMinutes = Math.max(1, Math.round(primaryRoute.duration / 60));

    return {
      source: "osrm",
      distanceKm: Number(distanceKm.toFixed(1)),
      durationMinutes,
      formattedDistance: formatDistanceKm(distanceKm),
      formattedDuration: formatDurationMinutes(durationMinutes),
      isLongDistance: false,
    };
  } catch {
    return estimateFallbackRoute(origin, destination);
  }
}

export async function POST(request: Request): Promise<NextResponse> {
  const clientEnv = getClientEnv();
  const serverEnv = getServerEnv();

  const allowedOrigins = [clientEnv.NEXT_PUBLIC_APP_URL, new URL(request.url).origin];
  if (!verifySameOriginRequest(request.headers, allowedOrigins)) {
    return NextResponse.json(
      { ok: false, error: "Cross-origin requests are not permitted." },
      { status: 403 },
    );
  }

  const clientIp = extractClientIp(request.headers);
  const ipHash = hashClientIp(clientIp, serverEnv.CSRF_SECRET);
  const limit = directionsRateLimiter.check(ipHash, 20, 60);

  if (!limit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many location checks. Please wait a moment and try again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(limit.retryAfterSeconds),
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = directionsRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: "Valid origin coordinates are required." },
      { status: 400 },
    );
  }

  const estimate = await resolveDrivingEstimate(
    { lat: parsed.data.originLat, lng: parsed.data.originLng },
    { lat: clientEnv.NEXT_PUBLIC_HOTEL_LAT, lng: clientEnv.NEXT_PUBLIC_HOTEL_LNG },
  );

  return NextResponse.json(
    {
      ok: true,
      estimate,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}
