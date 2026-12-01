import { Container, Grid, Section } from "@/components/layout";
import { Reveal } from "@/components/motion";
import { Heading, Icon, Text } from "@/components/ui";
import type { PublicRoom } from "@/lib/db/public-data";
import { getTodayIsoWat } from "@/lib/enquiries/schema";
import { getServerEnv } from "@/lib/env/server";
import { createFormToken } from "@/lib/security/abuse";
import { EnquiryForm } from "./EnquiryForm";

export interface ContactSectionProps {
  rooms: PublicRoom[];
  initialRoomSlug?: string;
}

export function ContactSection({ rooms, initialRoomSlug }: ContactSectionProps) {
  const { CSRF_SECRET } = getServerEnv();
  const initialFormToken = createFormToken(CSRF_SECRET);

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
            {/* Location & Direct Concierge Details */}
            <div className="col-span-4 lg:col-span-5">
              <Text variant="overline" tone="accent">
                Location &amp; Reservations
              </Text>
              <Heading as="h2" level="h1" id="contact-heading" className="mt-[var(--space-2)]">
                Find us in Egbu, Owerri North.
              </Heading>
              <Text variant="body" tone="secondary" className="mt-[var(--space-2)]">
                Tucked away minutes from central Owerri with direct road access toward Sam Mbakwe
                International Cargo Airport. Contact our reception desk for room dates, airport
                transfers, or private courtyard dining.
              </Text>

              <dl className="mt-[var(--space-5)] space-y-[var(--space-3)] border-t border-[var(--color-border-subtle)] pt-[var(--space-4)]">
                  <div>
                    <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                      <Icon name="location" className="text-[var(--color-accent-primary)]" />
                      <span>Address</span>
                    </dt>
                    <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                      [STREET ADDRESS PLACEHOLDER], Egbu, Owerri North, Imo State, Nigeria
                    </dd>
                  </div>

                    <div>
                      <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                        <Icon name="phone" className="text-[var(--color-accent-primary)]" />
                        <span>Reception &amp; WhatsApp Desk</span>
                      </dt>
                      <dd className="tabular-price type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                        [+234 000 000 0000]
                      </dd>
                    </div>

                      <div>
                        <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                          <Icon name="envelope" className="text-[var(--color-accent-primary)]" />
                          <span>Email</span>
                        </dt>
                        <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                          [reservations@brownsugarhotel.com]
                        </dd>
                      </div>

                        <div>
                          <dt className="type-overline flex items-center gap-[var(--space-1)] text-[var(--color-ink-secondary)]">
                            <Icon name="clock" className="text-[var(--color-accent-primary)]" />
                            <span>Hours</span>
                          </dt>
                          <dd className="type-body mt-[var(--space-0-5)] text-[var(--color-ink-primary)]">
                            Front Desk: 24 Hours · Kitchen &amp; Bar: 07:00 – 23:00 WAT daily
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
                      />
                    </div>
                  </Grid>
                </Reveal>
              </Container>
            </Section>
            );
}
