export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface HotelLocationConfig {
  name: string;
  address: string;
  cityRegion: string;
  postalCode: string;
  country: string;
  lat: number;
  lng: number;
  googleMapsShareUrl: string;
  googleMapsQuery: string;
  hasCustomCoordinates?: boolean;
}

export interface LandmarkCue {
  id: string;
  label: string;
  driveEstimate: string;
  detail: string;
}

export const DEFAULT_HOTEL_COORDINATES: GeoPoint = {
  lat: 5.467677,
  lng: 6.9736294,
};

export const HOTEL_ADDRESS =
  "Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri, Imo State, Nigeria";

export const HOTEL_GOOGLE_MAPS_SHARE_URL = "https://maps.app.goo.gl/C7kB1DHLYeYrxUxu7";

export const HOTEL_GOOGLE_MAPS_QUERY = "Brown Sugar Hotel and Apartment, Owerri";

export const HOTEL_LANDMARK_CUES: readonly LandmarkCue[] = [
  {
    id: "egbu-naze",
    label: "Egbu–Naze Road",
    driveEstimate: "~5 min",
    detail: "Direct access off Ogbo-osisi Road",
  },
  {
    id: "central-owerri",
    label: "Central Owerri",
    driveEstimate: "~12–15 min",
    detail: "Wetheral Road & Douglas axis",
  },
  {
    id: "sam-mbakwe-airport",
    label: "Sam Mbakwe Airport",
    driveEstimate: "~25–30 min",
    detail: "Imo International Cargo Airport (QOW)",
  },
] as const;

export function buildHotelLocationConfig(input: {
  lat: number;
  lng: number;
  googleMapsShareUrl?: string;
}): HotelLocationConfig {
  const hasCustomCoordinates =
    Math.abs(input.lat - DEFAULT_HOTEL_COORDINATES.lat) > 0.00001 ||
    Math.abs(input.lng - DEFAULT_HOTEL_COORDINATES.lng) > 0.00001;

  return {
    name: "Brown Sugar Hotel & Apartment, Owerri",
    address: HOTEL_ADDRESS,
    cityRegion: "Egbu, Owerri, Imo State",
    postalCode: "460105",
    country: "Nigeria",
    lat: input.lat,
    lng: input.lng,
    googleMapsShareUrl: input.googleMapsShareUrl || HOTEL_GOOGLE_MAPS_SHARE_URL,
    googleMapsQuery: HOTEL_GOOGLE_MAPS_QUERY,
    hasCustomCoordinates,
  };
}

export interface DirectionsUrlOptions {
  destination: GeoPoint;
  destinationLabel?: string;
  origin?: GeoPoint | null;
  travelMode?: "driving" | "walking";
  autoNavigate?: boolean;
}

/**
 * Builds an official Google Maps universal directions URL.
 * Works on Android (opens Google Maps app directly in turn-by-turn navigation),
 * iOS (opens Google Maps app if installed, otherwise mobile web), and desktop browsers.
 */
export function buildGoogleMapsDirectionsUrl({
  destination,
  origin,
  travelMode = "driving",
  autoNavigate = true,
}: DirectionsUrlOptions): string {
  const params = new URLSearchParams({
    api: "1",
    destination: `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`,
    travelmode: travelMode,
  });

  if (origin) {
    params.set("origin", `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`);
  }

  if (autoNavigate) {
    params.set("dir_action", "navigate");
  }

  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/**
 * Builds an Apple Maps universal directions URL for iOS, iPadOS, and macOS guests.
 */
export function buildAppleMapsDirectionsUrl({
  destination,
  destinationLabel = HOTEL_GOOGLE_MAPS_QUERY,
  origin,
  travelMode = "driving",
}: DirectionsUrlOptions): string {
  const params = new URLSearchParams({
    daddr: `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`,
    dirflg: travelMode === "walking" ? "w" : "d",
    q: destinationLabel,
  });

  if (origin) {
    params.set("saddr", `${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`);
  }

  return `https://maps.apple.com/?${params.toString()}`;
}

/**
 * Builds a zero-API-key Google Maps embed URL centered on the verified hotel profile
 * (or overridden coordinates when configured via env vars).
 */
export function buildGoogleMapsEmbedUrl(
  location: Pick<HotelLocationConfig, "lat" | "lng" | "googleMapsQuery" | "hasCustomCoordinates">,
): string {
  const query = location.hasCustomCoordinates
    ? `${location.lat.toFixed(6)},${location.lng.toFixed(6)}`
    : location.googleMapsQuery;

  const params = new URLSearchParams({
    q: query,
    ll: `${location.lat.toFixed(6)},${location.lng.toFixed(6)}`,
    hl: "en",
    z: "16",
    output: "embed",
  });

  return `https://maps.google.com/maps?${params.toString()}`;
}

/**
 * Formats coordinates as human-readable decimal degrees (e.g. 5.4677° N, 6.9736° E).
 */
export function formatCoordinates(point: GeoPoint): string {
  const latHemisphere = point.lat >= 0 ? "N" : "S";
  const lngHemisphere = point.lng >= 0 ? "E" : "W";
  return `${Math.abs(point.lat).toFixed(4)}° ${latHemisphere}, ${Math.abs(point.lng).toFixed(4)}° ${lngHemisphere}`;
}

/**
 * Computes great-circle distance in kilometers between two WGS84 points.
 */
export function calculateHaversineKm(from: GeoPoint, to: GeoPoint): number {
  const EARTH_RADIUS_KM = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;

  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

export function formatDistanceKm(distanceKm: number): string {
  if (distanceKm < 1) {
    const meters = Math.max(50, Math.round((distanceKm * 1000) / 10) * 10);
    return `${meters} m`;
  }
  if (distanceKm < 100) {
    return `${distanceKm.toFixed(1)} km`;
  }
  return `${Math.round(distanceKm).toLocaleString("en-NG")} km`;
}

export function formatDurationMinutes(durationMinutes: number): string {
  const rounded = Math.max(1, Math.round(durationMinutes));
  if (rounded < 60) {
    return `${rounded} min`;
  }
  const hours = Math.floor(rounded / 60);
  const minutes = rounded % 60;
  if (minutes === 0) {
    return `${hours} hr`;
  }
  return `${hours} hr ${minutes} min`;
}

export interface RouteEstimateResult {
  source: "osrm" | "estimated";
  distanceKm: number;
  durationMinutes: number | null;
  formattedDistance: string;
  formattedDuration: string | null;
  isLongDistance: boolean;
}

const MAX_PRACTICAL_DRIVE_KM = 1_200;

/**
 * Fallback driving estimate when OSRM is unreachable or the guest is far outside driving range.
 * Uses a conservative 1.28x urban/regional road-winding multiplier and typical Owerri/Nigerian road speeds.
 */
export function estimateFallbackRoute(from: GeoPoint, to: GeoPoint): RouteEstimateResult {
  const straightLineKm = calculateHaversineKm(from, to);

  if (straightLineKm > MAX_PRACTICAL_DRIVE_KM) {
    return {
      source: "estimated",
      distanceKm: Number(straightLineKm.toFixed(1)),
      durationMinutes: null,
      formattedDistance: formatDistanceKm(straightLineKm),
      formattedDuration: null,
      isLongDistance: true,
    };
  }

  const roadDistanceKm = straightLineKm < 0.2 ? straightLineKm : straightLineKm * 1.28;
  const averageSpeedKmh = roadDistanceKm <= 15 ? 32 : roadDistanceKm <= 80 ? 48 : 62;
  const durationMinutes = Math.max(2, Math.round((roadDistanceKm / averageSpeedKmh) * 60));

  return {
    source: "estimated",
    distanceKm: Number(roadDistanceKm.toFixed(1)),
    durationMinutes,
    formattedDistance: formatDistanceKm(roadDistanceKm),
    formattedDuration: formatDurationMinutes(durationMinutes),
    isLongDistance: false,
  };
}

/**
 * Detects Apple devices (iOS, iPadOS, macOS) client-side so we can subtly surface
 * an optional "Open in Apple Maps" link alongside the primary Google Maps trigger.
 */
export function isApplePlatform(userAgent: string, platform = "", maxTouchPoints = 0): boolean {
  if (/iPhone|iPad|iPod/i.test(userAgent)) {
    return true;
  }
  if (/Macintosh/i.test(userAgent) && (maxTouchPoints > 1 || /Mac/i.test(platform))) {
    return true;
  }
  return false;
}
