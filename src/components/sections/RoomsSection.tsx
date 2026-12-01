import { Container, Grid, Section } from "@/components/layout";
import { Reveal } from "@/components/motion";
import { Badge, ButtonLink, Heading, Icon, Price, Text } from "@/components/ui";
import type { PublicRoom } from "@/lib/db/public-data";

export interface RoomsSectionProps {
  rooms: PublicRoom[];
}

export function RoomsSection({ rooms }: RoomsSectionProps) {
  return (
    <Section id="rooms" polarity="subtle" spacing="lg" aria-labelledby="rooms-heading">
      <Container>
        <Grid className="border-b border-[var(--color-border-strong)]/50 pb-[var(--space-6)]">
          <div className="col-span-4 lg:col-span-6">
            <Text variant="overline" tone="accent">
              Rooms &amp; Suites
            </Text>
            <Heading as="h2" level="h1" id="rooms-heading" className="mt-[var(--space-2)]">
              Built for rest, light, and unhurried mornings.
            </Heading>
          </div>
          <div className="col-span-4 flex flex-col justify-end lg:col-span-5 lg:col-start-8">
            <Text variant="body" tone="secondary">
              Eight distinct room categories proportioned for business stays in Owerri, weekend
              retreats, and extended visits. Rates include 24-hour power, high-speed Wi-Fi, and
              courtyard access.
            </Text>
          </div>
        </Grid>

        {/* Alternating Asymmetric Editorial Spreads (zero uniform card rows) */}
        <div className="mt-[var(--space-6)] divide-y divide-[var(--color-border-strong)]/40">
          {rooms.map((room, index) => {
            const isEven = index % 2 === 0;
            const plateNumber = String(index + 1).padStart(2, "0");

            return (
              <Reveal key={room.slug} className="py-[var(--space-6)] first:pt-0 last:pb-0">
                <article>
                  <Grid className="items-center">
                    {/* Architectural Photo Plate Placeholder */}
                    <div
                      className={
                        isEven
                          ? "col-span-4 md:col-span-8 lg:col-span-6"
                          : "col-span-4 md:col-span-8 lg:order-2 lg:col-span-6 lg:col-start-7"
                      }
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-border-strong)] bg-[var(--color-bg-molasses)] p-[var(--space-4)] text-[var(--color-ink-on-dark)]">
                        <div
                          className="absolute inset-0 opacity-70"
                          style={{
                            background: isEven
                              ? "linear-gradient(135deg, rgba(154,82,30,0.28) 0%, rgba(24,17,13,0.92) 72%)"
                              : "linear-gradient(225deg, rgba(216,149,85,0.22) 0%, rgba(24,17,13,0.94) 76%)",
                          }}
                        />
                        <div className="relative z-10 flex h-full flex-col justify-between">
                          <div className="flex items-center justify-between">
                            <span className="tabular-price type-overline text-[var(--color-accent-on-dark)]">
                              Room Plate {plateNumber}
                            </span>
                            {room.isPlaceholder ? (
                              <Badge tone="dark">Placeholder Spec</Badge>
                            ) : null}
                          </div>
                          <div className="border-t border-[var(--color-border-on-dark)] pt-[var(--space-2)]">
                            <p className="type-small text-[var(--color-ink-on-dark)]">
                              {room.name.replace(" [PLACEHOLDER]", "")}
                            </p>
                            <p className="type-caption mt-[var(--space-0-5)] text-[var(--color-ink-muted-on-dark)]">
                              [PHOTOGRAPH PLACEHOLDER — Interior 4:3, natural daylight]
                            </p>
                          </div>
                        </div>
                      </div>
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
