import { Container, Grid, Section } from "@/components/layout";
import { Reveal } from "@/components/motion";
import { FestiveStar } from "@/components/seasonal";
import { ButtonLink, Heading, Icon, Price, Text } from "@/components/ui";
import type { PublicRoom } from "@/lib/db/public-data";
import { RoomPhotoFrame } from "./RoomPhotoFrame";

/**
 * Room photos by category slug. The first entry is the lead image (a bed shot).
 * Categories not listed here show the "photo coming soon" frame.
 */
const ROOM_IMAGES_MAP: Record<string, readonly string[]> = {
  exclusive: [
    "/images/rooms/exclusive-v2-1.jpg",
    "/images/rooms/exclusive-v2-2.jpg",
    "/images/rooms/exclusive-v2-3.jpg",
  ],
  premium: [
    "/images/rooms/premium-1.jpg",
    "/images/rooms/premium-2.jpg",
    "/images/rooms/premium-3.jpg",
    "/images/rooms/premium-4.jpg",
  ],
  deluxe: [
    "/images/rooms/deluxe-3.jpg",
    "/images/rooms/deluxe-2.jpg",
    "/images/rooms/deluxe-1.jpg",
  ],
  superior: [
    "/images/rooms/superior-1.jpg",
    "/images/rooms/superior-2.jpg",
    "/images/rooms/superior-3.jpg",
    "/images/rooms/superior-4.jpg",
  ],
  platinum: [
    "/images/rooms/platinum-1.jpg",
    "/images/rooms/platinum-2.jpg",
    "/images/rooms/platinum-3.jpg",
    "/images/rooms/platinum-4.jpg",
  ],
  "prestige-1": [
    "/images/rooms/prestige-1-1.jpg",
    "/images/rooms/prestige-1-2.jpg",
    "/images/rooms/prestige-1-3.jpg",
    "/images/rooms/prestige-1-4.jpg",
  ],
  "prestige-2": [
    "/images/rooms/prestige-2-1.jpg",
    "/images/rooms/prestige-2-2.jpg",
    "/images/rooms/prestige-2-3.jpg",
    "/images/rooms/prestige-2-4.jpg",
  ],
  "prestige-3": [
    "/images/rooms/prestige-3-v2-1.jpg",
    "/images/rooms/prestige-3-v2-2.jpg",
    "/images/rooms/prestige-3-v2-3.jpg",
    "/images/rooms/prestige-3-v2-4.jpg",
    "/images/rooms/prestige-3-v2-5.jpg",
    "/images/rooms/prestige-3-v2-6.jpg",
    "/images/rooms/prestige-3-v2-7.jpg",
    "/images/rooms/prestige-3-v2-8.jpg",
  ],
};

export interface RoomsSectionProps {
  rooms: PublicRoom[];
}

export function RoomsSection({ rooms }: RoomsSectionProps) {
  return (
    <Section id="rooms" polarity="subtle" spacing="lg" aria-labelledby="rooms-heading">
      <Container>
        <Grid className="border-b border-[var(--color-border-strong)]/50 pb-[var(--space-6)]">
          <div className="col-span-4 lg:col-span-6">
            <div className="flex items-center gap-[var(--space-1)]">
              <FestiveStar className="text-[0.85rem] text-[var(--color-festive-pine)]" />
              <Text variant="overline" tone="accent">
                Rooms · Festive Stays
              </Text>
            </div>
            <Heading as="h2" level="h1" id="rooms-heading" className="mt-[var(--space-2)]">
              Rest well. Wake up refreshed.
            </Heading>
          </div>
          <div className="col-span-4 flex flex-col justify-end lg:col-span-5 lg:col-start-8">
            <Text variant="body" tone="secondary">
              Eight room tiers for holiday getaways, work trips, and long stays. 24-hour power and
              fast Wi-Fi come standard, with complimentary breakfast on all room tiers.
            </Text>
          </div>
        </Grid>

        {/* Alternating Asymmetric Editorial Spreads (zero uniform card rows) */}
        <div className="mt-[var(--space-6)] divide-y divide-[var(--color-border-strong)]/40">
          {rooms.map((room, index) => {
            const isEven = index % 2 === 0;
            const plateNumber = String(index + 1).padStart(2, "0");
            const displayName = room.name.replace(" [PLACEHOLDER]", "");
            const roomImages = ROOM_IMAGES_MAP[room.slug] ?? [];

            return (
              <Reveal key={room.slug} className="py-[var(--space-6)] first:pt-0 last:pb-0">
                <article>
                  <Grid className="items-center">
                    {/* Real Room Photograph Frame */}
                    <div
                      className={
                        isEven
                          ? "col-span-4 md:col-span-8 lg:col-span-6"
                          : "col-span-4 md:col-span-8 lg:order-2 lg:col-span-6 lg:col-start-7"
                      }
                    >
                      <RoomPhotoFrame
                        roomName={displayName}
                        plateNumber={plateNumber}
                        images={roomImages}
                        isEven={isEven}
                        isPlaceholder={room.isPlaceholder}
                      />
                    </div>

                    {/* Room Editorial Copy & Tabular Rate */}
                    <div
                      className={
                        isEven
                          ? "col-span-4 md:col-span-8 lg:col-span-5 lg:col-start-8"
                          : "col-span-4 md:col-span-8 lg:order-1 lg:col-span-5"
                      }
                    >
                      <div className="flex items-baseline justify-between gap-[var(--space-2)]">
                        <Text variant="overline" tone="secondary">
                          {room.sizeSqm} m² · {room.bedConfig}
                        </Text>
                        <Text variant="caption" tone="secondary">
                          Up to {room.capacityGuests} guests
                        </Text>
                      </div>

                      <Heading as="h3" level="h2" className="mt-[var(--space-1)]">
                        {room.name.replace(" [PLACEHOLDER]", "")}
                      </Heading>

                      <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
                        {room.description}
                      </Text>

                      {/* Clean typographic amenity list (zero emoji bullets) */}
                      <ul className="mt-[var(--space-3)] grid grid-cols-1 gap-y-[var(--space-1)] border-y border-[var(--color-border-subtle)] py-[var(--space-2)] sm:grid-cols-2 sm:gap-x-[var(--space-3)]">
                        {room.amenities.map((amenity) => (
                          <li
                            key={amenity}
                            className="type-small flex items-baseline gap-[var(--space-1)] text-[var(--color-ink-primary)]"
                          >
                            <span
                              aria-hidden="true"
                              className="h-[4px] w-[4px] shrink-0 translate-y-[-3px] rounded-full bg-[var(--color-accent-primary)]"
                            />
                            <span>{amenity}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-[var(--space-3)] flex flex-wrap items-center justify-between gap-[var(--space-2)]">
                        <div>
                          <Text variant="caption" tone="secondary">
                            {room.isPlaceholder ? "Indicative rate [PLACEHOLDER]" : "Nightly rate"}
                          </Text>
                          <Price
                            amountNaira={room.ratePerNightNaira}
                            suffix="/ night"
                            className="type-h3 text-[var(--color-ink-primary)]"
                          />
                        </div>
                        <ButtonLink
                          href={`/?room=${encodeURIComponent(room.slug)}#contact`}
                          variant="secondary"
                        >
                          <span>Request Dates</span>
                          <Icon name="arrow-right" />
                        </ButtonLink>
                      </div>
                    </div>
                  </Grid>
                </article>
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Section>
  );
}
