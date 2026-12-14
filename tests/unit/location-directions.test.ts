import { describe, expect, it } from "vitest";
import {
  formatDistanceKm,
  getDirectionsUrl,
  getDistanceKm,
  getMapEmbedUrl,
} from "@/lib/location/hotel-location";

describe("hotel location & mobile directions", () => {
  it("builds Google Maps auto-navigate URLs with and without origin", () => {
    const base = getDirectionsUrl();
    expect(base).toContain("https://www.google.com/maps/dir/?");
    expect(base).toContain("destination=5.467677%2C6.9736294");
    expect(base).toContain("dir_action=navigate");
    expect(base).not.toContain("origin=");

    const withOrigin = getDirectionsUrl({ lat: 5.427, lng: 7.206 });
    expect(withOrigin).toContain("origin=5.427000%2C7.206000");
  });

  it("builds a zero-key Google Maps embed URL", () => {
    const embed = getMapEmbedUrl();
    expect(embed).toContain("https://maps.google.com/maps?");
    expect(embed).toContain("q=Brown+Sugar+Hotel+and+Apartment%2C+Owerri");
    expect(embed).toContain("output=embed");
  });

  it("calculates and formats Haversine distance", () => {
    const km = getDistanceKm({ lat: 5.4271, lng: 7.206 });
    expect(km).toBeGreaterThan(20);
    expect(km).toBeLessThan(35);
    expect(formatDistanceKm(0.42)).toBe("420 m away");
    expect(formatDistanceKm(8.46)).toBe("8.5 km away");
  });
});
