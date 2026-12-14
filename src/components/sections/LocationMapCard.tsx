"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Badge, Button, Heading, Icon, Text } from "@/components/ui";
import {
  buildAppleMapsDirectionsUrl,
  buildGoogleMapsDirectionsUrl,
  buildGoogleMapsEmbedUrl,
  formatCoordinates,
  type GeoPoint,
  HOTEL_LANDMARK_CUES,
  type HotelLocationConfig,
  isApplePlatform,
  type RouteEstimateResult,
} from "@/lib/location/hotel-location";
import { cn } from "@/lib/utils/format";

export interface LocationMapCardProps {
  location: HotelLocationConfig;
}

type GeolocationStatus =
  "idle" | "locating" | "ready" | "denied" | "unavailable" | "timeout" | "error";

interface EstimateApiResponse {
  ok: boolean;
  estimate?: RouteEstimateResult;
  error?: string;
}

const subscribeNoop = () => () => {};

function getApplePlatformClientSnapshot(): boolean {
  return isApplePlatform(
    window.navigator.userAgent,
    window.navigator.platform ?? "",
    window.navigator.maxTouchPoints ?? 0,
  );
}

function getApplePlatformServerSnapshot(): boolean {
  return false;
}

export function LocationMapCard({ location }: LocationMapCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [mapInteractive, setMapInteractive] = useState(false);
  const [copied, setCopied] = useState(false);
  const showAppleMaps = useSyncExternalStore(
    subscribeNoop,
    getApplePlatformClientSnapshot,
    getApplePlatformServerSnapshot,
  );

  const [geoStatus, setGeoStatus] = useState<GeolocationStatus>("idle");
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [userOrigin, setUserOrigin] = useState<GeoPoint | null>(null);
  const [estimate, setEstimate] = useState<RouteEstimateResult | null>(null);

  // Lazy-mount the Google Maps iframe only as the card scrolls near the viewport
  useEffect(() => {
    if (shouldLoadMap) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      const frameId = window.requestAnimationFrame(() => setShouldLoadMap(true));
      return () => window.cancelAnimationFrame(frameId);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadMap]);

  const destination = useMemo<GeoPoint>(
    () => ({ lat: location.lat, lng: location.lng }),
    [location.lat, location.lng],
  );

  const embedUrl = useMemo(() => buildGoogleMapsEmbedUrl(location), [location]);

  const googleDirectionsUrl = useMemo(
    () =>
      buildGoogleMapsDirectionsUrl({
        destination,
        origin: userOrigin,
        travelMode: "driving",
        autoNavigate: true,
      }),
    [destination, userOrigin],
  );

  const appleDirectionsUrl = useMemo(
    () =>
      buildAppleMapsDirectionsUrl({
        destination,
        destinationLabel: location.googleMapsQuery,
        origin: userOrigin,
        travelMode: "driving",
      }),
    [destination, location.googleMapsQuery, userOrigin],
  );

  const formattedCoords = useMemo(() => formatCoordinates(destination), [destination]);

  const handleCopyAddress = useCallback(async () => {
    const shareText = `${location.name}\n${location.address}\n${location.googleMapsShareUrl}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setGeoMessage("Could not access clipboard — tap Get Directions to open the pin directly.");
    }
  }, [location.address, location.googleMapsShareUrl, location.name]);

  const handleLocateMe = useCallback(() => {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setGeoStatus("unavailable");
      setGeoMessage(
        "Your browser doesn't expose location services — tap Get Directions to route directly inside Google Maps.",
      );
      return;
    }

    setGeoStatus("locating");
    setGeoMessage(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const origin: GeoPoint = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setUserOrigin(origin);

        try {
          const response = await fetch("/api/directions/estimate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              originLat: origin.lat,
              originLng: origin.lng,
            }),
          });

          const data = (await response.json()) as EstimateApiResponse;
          if (!response.ok || !data.ok || !data.estimate) {
            setGeoStatus("error");
            setGeoMessage(
              data.error ??
                "Location locked, but we couldn't compute ETA right now. Tap Get Directions for live turn-by-turn routing.",
            );
            return;
          }

          setEstimate(data.estimate);
          setGeoStatus("ready");
          setGeoMessage(null);
        } catch {
          setGeoStatus("error");
          setGeoMessage(
            "Location locked, but route preview is temporarily unavailable. Tap Get Directions to start live navigation.",
          );
        }
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setGeoStatus("denied");
          setGeoMessage(
            "Location permission wasn't granted — tap Get Directions to let Google Maps route from your device automatically.",
          );
          return;
        }
        if (error.code === error.TIMEOUT) {
          setGeoStatus("timeout");
          setGeoMessage(
            "GPS took too long to respond — tap Get Directions to launch turn-by-turn navigation directly.",
          );
          return;
        }
        setGeoStatus("unavailable");
        setGeoMessage(
          "We couldn't detect your position — tap Get Directions to open our verified pin in Google Maps.",
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 8_000,
        maximumAge: 60_000,
      },
    );
  }, []);

  return (
    <div
      ref={containerRef}
      id="directions"
      className="mt-[var(--space-8)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] shadow-[var(--shadow-subtle)]"
    >
      {/* Top Editorial Header & Action Controls */}
      <div className="flex flex-col gap-[var(--space-4)] border-b border-[var(--color-border-subtle)] p-[var(--space-4)] md:p-[var(--space-5)] lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-[38rem]">
          <div className="flex flex-wrap items-center gap-[var(--space-1)]">
            <Text variant="overline" tone="accent">
              Directions &amp; Live Map
            </Text>
            <Badge tone="neutral" className="tabular-price">
              <Icon name="location" className="text-[var(--color-accent-primary)]" />
              <span>{formattedCoords}</span>
            </Badge>
          </div>

          <Heading as="h3" level="h3" className="mt-[var(--space-1)]">
            Navigate straight to our gate.
          </Heading>
          <Text variant="small" tone="secondary" className="mt-[var(--space-1)]">
            Launch turn-by-turn driving directions in one tap, or check your live distance and drive
            time from where you are now.
          </Text>
        </div>

        {/* Action Cluster (all >= 44px touch targets) */}
        <div className="flex flex-wrap items-center gap-[var(--space-1-5)]">
          <a
            href={googleDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="type-small inline-flex min-h-[var(--size-touch-min)] items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-xs)] border border-transparent bg-[var(--color-accent-primary)] px-[var(--space-3)] py-[var(--space-1)] font-medium tracking-[0.01em] text-[var(--color-bg-paper)] transition-[background-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-accent-hover)] active:translate-y-[1px]"
          >
            <Icon name="directions" />
            <span>
              {estimate && !estimate.isLongDistance && estimate.formattedDuration
                ? `Start Navigation (${estimate.formattedDuration})`
                : "Get Directions"}
            </span>
          </a>

          <Button
            variant="secondary"
            onClick={handleLocateMe}
            disabled={geoStatus === "locating"}
            aria-busy={geoStatus === "locating"}
          >
            <Icon
              name="crosshairs"
              className={cn(
                "text-[var(--color-accent-primary)]",
                geoStatus === "locating" && "animate-pulse",
              )}
            />
            <span>
              {geoStatus === "locating"
                ? "Locating…"
                : geoStatus === "ready"
                  ? "Refresh my ETA"
                  : "Show my distance & ETA"}
            </span>
          </Button>

          <Button
            variant="ghost"
            onClick={handleCopyAddress}
            aria-label="Copy hotel address and Google Maps link"
          >
            <Icon name={copied ? "check" : "copy"} className="text-[var(--color-ink-secondary)]" />
            <span>{copied ? "Copied pin" : "Copy address"}</span>
          </Button>
        </div>
      </div>

      {/* Live Distance & ETA / Geolocation Feedback Bar */}
      <div aria-live="polite" aria-atomic="true">
        {geoStatus === "ready" && estimate ? (
          <div className="flex flex-col gap-[var(--space-2)] border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)]/65 px-[var(--space-4)] py-[var(--space-3)] md:flex-row md:items-center md:justify-between md:px-[var(--space-5)]">
            <div className="flex flex-wrap items-center gap-[var(--space-2)]">
              <Badge tone="sage" className="tabular-price">
                <Icon name="route" />
                <span>
                  {estimate.isLongDistance
                    ? `${estimate.formattedDistance} from Owerri`
                    : `${estimate.formattedDistance} · ~${estimate.formattedDuration} drive`}
                </span>
              </Badge>
              <Text variant="small" tone="secondary">
                {estimate.isLongDistance
                  ? "Travelling into Owerri? Use the enquiry form above to arrange a Sam Mbakwe Airport pickup."
                  : estimate.source === "osrm"
                    ? "Live road route locked — Get Directions now routes from your current location."
                    : "Estimated drive time locked — Get Directions now routes from your current location."}
              </Text>
            </div>
            {showAppleMaps ? (
              <a
                href={appleDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="type-small inline-flex min-h-[var(--size-touch-min)] shrink-0 items-center gap-[var(--space-1)] font-medium text-[var(--color-ink-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
              >
                <span>Open in Apple Maps</span>
                <Icon name="arrow-external" className="text-[0.75rem]" />
              </a>
            ) : null}
          </div>
        ) : geoMessage ? (
          <div className="flex items-start gap-[var(--space-1-5)] border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-subtle)]/65 px-[var(--space-4)] py-[var(--space-2-5)] md:px-[var(--space-5)]">
            <Icon name="alert" className="mt-[3px] text-[var(--color-accent-primary)]" />
            <Text variant="small" tone="secondary">
              {geoMessage}
            </Text>
          </div>
        ) : null}
      </div>

      {/* Embedded Map Viewport with Mobile Scroll-Trap Guard */}
      <div
        data-lenis-prevent={mapInteractive ? "" : undefined}
        className="relative h-[20rem] w-full bg-[var(--color-bg-subtle)] sm:h-[23rem] lg:h-[26rem]"
      >
        {shouldLoadMap ? (
          <iframe
            title={`Google Map showing ${location.name} at ${location.address}`}
            src={embedUrl}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            onLoad={() => setIframeLoaded(true)}
            className={cn(
              "h-full w-full border-0 transition-opacity duration-[var(--duration-normal)] ease-[var(--ease-standard)]",
              iframeLoaded ? "opacity-100" : "opacity-0",
              !mapInteractive && "pointer-events-none",
            )}
          />
        ) : null}

        {/* Warm Editorial Skeleton while lazy iframe loads */}
        {!iframeLoaded ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-[var(--space-1-5)] bg-[var(--color-bg-subtle)] text-[var(--color-ink-secondary)]"
          >
            <Icon name="location" className="text-[1.5rem] text-[var(--color-accent-primary)]" />
            <span className="type-small">Loading Egbu, Owerri map…</span>
          </div>
        ) : null}

        {/* Scroll-Trap Guard Overlay (prevents accidental touch/wheel hijacking) */}
        {!mapInteractive ? (
          <button
            type="button"
            onClick={() => setMapInteractive(true)}
            aria-label="Enable interactive map panning and zooming"
            className="group absolute inset-0 flex cursor-pointer items-end justify-start bg-transparent p-[var(--space-3)] text-left focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--color-accent-primary)]"
          >
            <span className="type-caption inline-flex min-h-[var(--size-touch-min)] items-center gap-[var(--space-1)] rounded-[10px] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/92 px-[var(--space-2-5)] font-medium text-[var(--color-ink-on-dark)] shadow-[var(--shadow-elevated)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] group-hover:bg-[var(--color-accent-primary)]">
              <Icon name="location" />
              <span>Tap map to pan &amp; zoom</span>
            </span>
          </button>
        ) : (
          <div className="pointer-events-none absolute top-[var(--space-2)] right-[var(--space-2)] z-10">
            <button
              type="button"
              onClick={() => setMapInteractive(false)}
              className="type-caption pointer-events-auto inline-flex min-h-[var(--size-touch-min)] cursor-pointer items-center gap-[var(--space-1)] rounded-[10px] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/92 px-[var(--space-2)] font-medium text-[var(--color-ink-on-dark)] shadow-[var(--shadow-elevated)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-accent-primary)]"
            >
              <Icon name="lock" />
              <span>Lock map scroll</span>
            </button>
          </div>
        )}
      </div>

      {/* Bottom Landmark Travel-Time Cues + Secondary Platform Links */}
      <div className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]/55 px-[var(--space-4)] py-[var(--space-3)] md:px-[var(--space-5)]">
        <div className="grid grid-cols-1 gap-[var(--space-2)] sm:grid-cols-3">
          {HOTEL_LANDMARK_CUES.map((landmark) => (
            <div
              key={landmark.id}
              className="flex items-start gap-[var(--space-1-5)] rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] px-[var(--space-2-5)] py-[var(--space-2)]"
            >
              <Icon name="car" className="mt-[3px] text-[var(--color-accent-primary)]" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-x-[var(--space-1)]">
                  <span className="type-small font-medium text-[var(--color-ink-primary)]">
                    {landmark.label}
                  </span>
                  <span className="type-caption tabular-price font-medium text-[var(--color-accent-primary)]">
                    {landmark.driveEstimate}
                  </span>
                </div>
                <p className="type-caption mt-[2px] text-[var(--color-ink-secondary)]">
                  {landmark.detail}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-[var(--space-3)] flex flex-wrap items-center justify-between gap-[var(--space-2)] border-t border-[var(--color-border-subtle)]/80 pt-[var(--space-2-5)]">
          <Text variant="caption" tone="secondary">
            Verified Google Business listing · Plot 4 Sam Okoli Drive, Egbu–Naze, Owerri 460105
          </Text>

          <div className="flex flex-wrap items-center gap-[var(--space-3)]">
            <a
              href={location.googleMapsShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="type-caption inline-flex items-center gap-[var(--space-0-5)] font-medium text-[var(--color-ink-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
            >
              <span>Open in Google Maps</span>
              <Icon name="arrow-external" className="text-[0.6875rem]" />
            </a>

            {showAppleMaps && geoStatus !== "ready" ? (
              <a
                href={appleDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="type-caption inline-flex items-center gap-[var(--space-0-5)] font-medium text-[var(--color-ink-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
              >
                <span>Open in Apple Maps</span>
                <Icon name="arrow-external" className="text-[0.6875rem]" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
