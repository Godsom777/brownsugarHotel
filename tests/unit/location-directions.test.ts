import { describe, expect, it, vi } from "vitest";
import { resolveDrivingEstimate } from "@/app/api/directions/estimate/route";
import {
  buildAppleMapsDirectionsUrl,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  buildHotelLocationConfig,
  calculateHaversineKm,
  DEFAULT_HOTEL_COORDINATES,
  estimateFallbackRoute,
  formatCoordinates,
  isApplePlatform,
} from "@/lib/location/hotel-location";

describe("hotel location & mobile directions helpers", () => {
  it("builds Google Maps universal turn-by-turn navigation URLs with and without origin", () => {
    const destOnly = buildGoogleMapsDirectionsUrl({
      destination: DEFAULT_HOTEL_COORDINATES,
    });
    expect(destOnly).toContain("https://www.google.com/maps/dir/?");
    expect(destOnly).toContain("api=1");
    expect(destOnly).toContain("destination=5.467677%2C6.973629");
    expect(destOnly).toContain("travelmode=driving");
    expect(destOnly).toContain("dir_action=navigate");
    expect(destOnly).not.toContain("origin=");

    const withOrigin = buildGoogleMapsDirectionsUrl({
      destination: DEFAULT_HOTEL_COORDINATES,
      origin: { lat: 5.427, lng: 7.206 },
    });
    expect(withOrigin).toContain("origin=5.427000%2C7.206000");
  });

  it("builds Apple Maps driving direction URLs", () => {
    const url = buildAppleMapsDirectionsUrl({
      destination: DEFAULT_HOTEL_COORDINATES,
      origin: { lat: 5.485, lng: 7.035 },
    });

    expect(url).toContain("https://maps.apple.com/?");
    expect(url).toContain("daddr=5.467677%2C6.973629");
    expect(url).toContain("saddr=5.485000%2C7.035000");
    expect(url).toContain("dirflg=d");
  });

  it("builds zero-key Google Maps embed URLs using verified listing query or custom override", () => {
    const defaultConfig = buildHotelLocationConfig(DEFAULT_HOTEL_COORDINATES);
    const defaultEmbed = buildGoogleMapsEmbedUrl(defaultConfig);
    expect(defaultEmbed).toContain("https://maps.google.com/maps?");
    expect(defaultEmbed).toContain("q=Brown+Sugar+Hotel+and+Apartment%2C+Owerri");
    expect(defaultEmbed).toContain("output=embed");

    const customConfig = buildHotelLocationConfig({ lat: 5.49, lng: 7.05 });
    const customEmbed = buildGoogleMapsEmbedUrl(customConfig);
    expect(customEmbed).toContain("q=5.490000%2C7.050000");
  });

  it("computes realistic Haversine distances and driving fallbacks", () => {
    // Sam Mbakwe International Cargo Airport (QOW) to Brown Sugar Hotel
    const airport = { lat: 5.4271, lng: 7.206 };
    const straightKm = calculateHaversineKm(airport, DEFAULT_HOTEL_COORDINATES);
    expect(straightKm).toBeGreaterThan(20);
    expect(straightKm).toBeLessThan(35);

    const localEstimate = estimateFallbackRoute(airport, DEFAULT_HOTEL_COORDINATES);
    expect(localEstimate.source).toBe("estimated");
    expect(localEstimate.isLongDistance).toBe(false);
    expect(localEstimate.durationMinutes).toBeGreaterThan(20);
    expect(localEstimate.formattedDuration).toMatch(/min|hr/);

    // London to Owerri should trigger long-distance mode
    const london = { lat: 51.5072, lng: -0.1276 };
    const international = estimateFallbackRoute(london, DEFAULT_HOTEL_COORDINATES);
    expect(international.isLongDistance).toBe(true);
    expect(international.durationMinutes).toBeNull();
    expect(international.formattedDuration).toBeNull();
  });

  it("formats coordinates and detects Apple devices accurately", () => {
    expect(formatCoordinates(DEFAULT_HOTEL_COORDINATES)).toBe("5.4677° N, 6.9736° E");
    expect(isApplePlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe(true);
    expect(isApplePlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5)).toBe(
      true,
    );
    expect(isApplePlatform("Mozilla/5.0 (Linux; Android 15; Pixel 9)", "Linux armv8l", 5)).toBe(
      false,
    );
  });

  it("uses OSRM road routing when available and gracefully falls back on upstream failure", async () => {
    const owerriCenter = { lat: 5.4836, lng: 7.0332 };

    const okFetch = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          code: "Ok",
          routes: [{ distance: 8460, duration: 920 }],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const live = await resolveDrivingEstimate(owerriCenter, DEFAULT_HOTEL_COORDINATES, okFetch);
    expect(live.source).toBe("osrm");
    expect(live.distanceKm).toBe(8.5);
    expect(live.durationMinutes).toBe(15);
    expect(live.formattedDistance).toBe("8.5 km");
    expect(live.formattedDuration).toBe("15 min");

    const failedFetch = vi.fn<typeof fetch>().mockRejectedValue(new Error("timeout"));
    const fallback = await resolveDrivingEstimate(
      owerriCenter,
      DEFAULT_HOTEL_COORDINATES,
      failedFetch,
    );
    expect(fallback.source).toBe("estimated");
    expect(fallback.isLongDistance).toBe(false);
    expect(fallback.distanceKm).toBeGreaterThan(5);
  });
});
