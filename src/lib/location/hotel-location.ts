export interface GeoPoint {
  lat: number;
  lng: number;
}

export const HOTEL_LOCATION = {
  name: "Brown Sugar Hotel & Apartment, Owerri",
  address: "Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri, Imo State, Nigeria",
  lat: 5.467677,
  lng: 6.9736294,
  googleMapsUrl: "https://maps.app.goo.gl/C7kB1DHLYeYrxUxu7",
  googleMapsQuery: "Brown Sugar Hotel and Apartment, Owerri",
} as const;

export function getDirectionsUrl(origin?: GeoPoint | null): string {
  const params = new URLSearchParams({
    api: "1",
    destination: `${HOTEL_LOCATION.lat},${HOTEL_LOCATION.lng}`,
    travelmode: "driving",
    dir_action: "navigate",
  });

  if (origin) {
    params.set("origin", `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`);
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function getMapEmbedUrl(): string {
  const params = new URLSearchParams({
    q: HOTEL_LOCATION.googleMapsQuery,
    ll: `${HOTEL_LOCATION.lat},${HOTEL_LOCATION.lng}`,
    hl: "en",
    z: "16",
    output: "embed",
  });

  return `https://maps.google.com/maps?${params.toString()}`;
}

export function getDistanceKm(
  from: GeoPoint,
  to: GeoPoint = { lat: HOTEL_LOCATION.lat, lng: HOTEL_LOCATION.lng },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLng / 2) ** 2;

  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    return `${Math.max(50, Math.round((distanceKm * 1000) / 10) * 10)} m away`;
  }
  if (distanceKm < 100) {
    return `${distanceKm.toFixed(1)} km away`;
  }
  return `${Math.round(distanceKm).toLocaleString("en-NG")} km away`;
}
