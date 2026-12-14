"use client";

import { useState } from "react";
import { Badge, Button, Heading, Icon, Text } from "@/components/ui";
import {
  formatDistanceKm,
  type GeoPoint,
  getDirectionsUrl,
  getDistanceKm,
  getMapEmbedUrl,
  HOTEL_LOCATION,
} from "@/lib/location/hotel-location";

export function LocationMapCard() {
  const [origin, setOrigin] = useState<GeoPoint | null>(null);
  const [distanceLabel, setDistanceLabel] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const directionsUrl = getDirectionsUrl(origin);
  const embedUrl = getMapEmbedUrl();

  function handleLocate() {
    if (!("geolocation" in navigator)) {
      setError("Location unavailable — tap Get Directions to route in Google Maps.");
      return;
    }

    setLocating(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setOrigin(point);
        setDistanceLabel(formatDistanceKm(getDistanceKm(point)));
        setLocating(false);
      },
      () => {
        setError("Couldn't read your location — tap Get Directions to open Google Maps directly.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8_000, maximumAge: 60_000 },
    );
  }

  return (
    <div
      id="directions"
      className="mt-[var(--space-8)] overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] shadow-[var(--shadow-subtle)]"
    >
      <div className="flex flex-col gap-[var(--space-3)] border-b border-[var(--color-border-subtle)] p-[var(--space-4)] md:flex-row md:items-center md:justify-between md:p-[var(--space-5)]">
        <div>
          <div className="flex flex-wrap items-center gap-[var(--space-1)]">
            <Heading as="h3" level="h3">
              Map &amp; Directions
            </Heading>
            {distanceLabel ? (
              <Badge tone="sage" className="tabular-price">
                {distanceLabel}
              </Badge>
            ) : null}
          </div>
          <Text variant="small" tone="secondary" className="mt-[var(--space-0-5)]">
            {HOTEL_LOCATION.address}
          </Text>
          {error ? (
            <Text variant="caption" tone="secondary" className="mt-[var(--space-1)]">
              {error}
            </Text>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-[var(--space-1-5)]">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="type-small inline-flex min-h-[var(--size-touch-min)] items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-xs)] bg-[var(--color-accent-primary)] px-[var(--space-3)] py-[var(--space-1)] font-medium text-[var(--color-bg-paper)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-accent-hover)]"
          >
            <Icon name="directions" />
            <span>Get Directions</span>
          </a>

          <Button variant="secondary" onClick={handleLocate} disabled={locating}>
            <Icon name="crosshairs" className="text-[var(--color-accent-primary)]" />
            <span>{locating ? "Locating…" : "Check my distance"}</span>
          </Button>
        </div>
      </div>

      <div className="h-[19rem] w-full bg-[var(--color-bg-subtle)] sm:h-[22rem]">
        <iframe
          title={`Google Map for ${HOTEL_LOCATION.name}`}
          src={embedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
        />
      </div>
    </div>
  );
}
