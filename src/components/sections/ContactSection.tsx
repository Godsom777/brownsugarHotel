import { Container, Grid, Section } from "@/components/layout";
import { Reveal } from "@/components/motion";
import { FestiveHollyAccent, FestiveStar } from "@/components/seasonal";
import { Heading, Icon, Text } from "@/components/ui";
import type { PublicRoom } from "@/lib/db/public-data";
import { getTodayIsoWat } from "@/lib/enquiries/schema";
import { getClientEnv } from "@/lib/env/client";
import { getServerEnv } from "@/lib/env/server";
import { getDirectionsUrl } from "@/lib/location/hotel-location";
import { createFormToken } from "@/lib/security/abuse";
import { EnquiryForm } from "./EnquiryForm";
import { LocationMapCard } from "./LocationMapCard";

export interface ContactSectionProps {
  rooms: PublicRoom[];
  initialRoomSlug?: string;
}

export function ContactSection({ rooms, initialRoomSlug }: ContactSectionProps) {
  const { CSRF_SECRET } = getServerEnv();
  const { NEXT_PUBLIC_WHATSAPP_NUMBER } = getClientEnv();
  const initialFormToken = createFormToken(CSRF_SECRET);
  const quickDirectionsUrl = getDirectionsUrl();

  const today = new Date();
  const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const defaultCheckIn = getTodayIsoWat(today);
  const defaultCheckOut = getTodayIsoWat(tomorrow);

  const roomOptions = rooms.map((room) => ({
    slug: room.slug,
    name: room.name,
    ratePerNightNaira: room.ratePerNightNaira,
    capacityGuests: room.capacityGuests,
  }));

  return (
    <Section id="contact" polarity="light" spacing="lg" aria-labelledby="contact-heading">
      <Container>
        <Reveal>
          <Grid className="items-start">
            {/* Location & Direct Desk Details */}
            <div className="col-span-4 lg:col-span-5">
              <div className="flex items-center gap-[var(--space-1)]">
                <FestiveStar className="text-[0.85rem] text-[var(--color-festive-pine)]" />
                <Text variant="overline" tone="accent">
                  Visit or Call · Holiday Desk
                </Text>
              </div>
              <Heading as="h2" level="h1" id="contact-heading" className="mt-[var(--space-2)]">
                Find us in Egbu, Owerri.
              </Heading>
              <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
                Minutes from central Owerri and an easy drive from Sam Mbakwe Airport. Call or send
                a note for festive stays, airport pickups, or a Christmas table at Brown Sugar
                Views.
              </Text>

              <div className="mt-[var(--space-3)] flex items-center gap-[var(--space-1)] rounded-[12px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] px-[var(--space-2)] py-[var(--space-1)]">
                <FestiveHollyAccent polarity="light" />
                <p className="type-caption text-[var(--color-ink-secondary)]">
                  Season&apos;s Greetings — Christmas platters &amp; group reservations welcome
                  daily.
                </p>
              </div>

              <dl className="mt-[var(--space-5)] space-y-[var(--space-3)] border-t border-[var(--color-border-subtle)] pt-[var(--space-4)]">
                <div>
                  <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                    <Icon name="location" className="text-[var(--color-accent-primary)]" />
                    <span>Address</span>
                  </dt>
                  <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                    <p>
                      Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri, Imo State
                    </p>
                    <a
                      href={quickDirectionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="type-small mt-[var(--space-1)] inline-flex items-center gap-[var(--space-1)] font-medium text-[var(--color-accent-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-hover)]"
                    >
                      <Icon name="directions" />
                      <span>Open turn-by-turn directions</span>
                    </a>
                  </dd>
                </div>

                <div>
                  <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                    <Icon name="phone" className="text-[var(--color-accent-primary)]" />
                    <span>Phone &amp; WhatsApp</span>
                  </dt>
                  <dd className="tabular-price type-body mt-[var(--space-0-5)] space-y-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                    <div>
                      <a
                        href="tel:+2348133238280"
                        className="underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
                      >
                        08133238280
                      </a>
                    </div>
                    <div>
                      To talk to a Manager call -{" "}
                      <a
                        href="tel:+2348088853119"
                        className="underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
                      >
                        08088853119
                      </a>
                    </div>
                    <div>
                      Or for Complaints -{" "}
                      <a
                        href="tel:+2348111233311"
                        className="underline decoration-[var(--color-border-strong)] underline-offset-4 hover:text-[var(--color-accent-primary)]"
                      >
                        08111233311
                      </a>
                    </div>
                  </dd>
                </div>

                <div>
                  <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                    <Icon name="envelope" className="text-[var(--color-accent-primary)]" />
                    <span>Email</span>
                  </dt>
                  <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                    reservations@brownsugarhotel.com
                  </dd>
                </div>

                <div>
                  <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                    <Icon name="clock" className="text-[var(--color-accent-primary)]" />
                    <span>Hours</span>
                  </dt>
                  <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                    Front desk 24/7 · Kitchen 24hrs
                  </dd>
                </div>
              </dl>
            </div>

            {/* Hardened Reservation & Event Enquiry Form */}
            <div className="col-span-4 md:col-span-8 lg:col-span-6 lg:col-start-7">
              <EnquiryForm
                initialFormToken={initialFormToken}
                rooms={roomOptions}
                initialRoomSlug={initialRoomSlug}
                defaultCheckIn={defaultCheckIn}
                defaultCheckOut={defaultCheckOut}
                whatsAppNumber={NEXT_PUBLIC_WHATSAPP_NUMBER}
              />
            </div>
          </Grid>

          <LocationMapCard />
        </Reveal>
      </Container>
    </Section>
  );
}
