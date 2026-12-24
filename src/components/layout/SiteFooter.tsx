import Link from "next/link";
import { FestiveHollyAccent, FestiveStar } from "@/components/seasonal";
import { BrandLogo, Icon, Text } from "@/components/ui";
import { getDirectionsUrl } from "@/lib/location/hotel-location";
import { Container, Grid } from "./Grid";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const directionsUrl = getDirectionsUrl();

  return (
    <footer
      data-polarity="dark"
      className="surface-grain relative border-t border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)] py-[var(--space-10)] text-[var(--color-ink-on-dark)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80"
        style={{
          background:
            "linear-gradient(90deg, var(--color-festive-pine) 0%, var(--color-festive-gold-on-dark) 50%, var(--color-festive-crimson) 100%)",
        }}
      />
      <div className="relative z-10">
        <Container>
          <Grid className="border-b border-[var(--color-border-on-dark)] pb-[var(--space-8)]">
            <div className="col-span-4 lg:col-span-5">
              <Link
                href="/"
                className="inline-block text-[var(--color-ink-on-dark)] transition-opacity duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:opacity-90"
              >
                <span className="sr-only">Brown Sugar Hotel &amp; Apartment Owerri — Home</span>
                <BrandLogo aria-hidden={true} className="h-[5.75rem] w-auto" />
              </Link>
              <Text variant="body" tone="muted-dark" className="mt-[var(--space-3)]">
                Clean rooms, good food, and quiet evenings in Egbu, Owerri.
              </Text>
              <div className="mt-[var(--space-3)] inline-flex items-center gap-[var(--space-1)] rounded-full border border-[var(--color-border-on-dark)] bg-[var(--color-bg-molasses)]/75 px-[var(--space-2)] py-[0.375rem]">
                <FestiveHollyAccent polarity="dark" />
                <span className="type-caption text-[var(--color-festive-gold-on-dark)]">
                  Season&apos;s Greetings &amp; Merry Christmas from Owerri.
                </span>
              </div>
            </div>

            <div className="col-span-4 md:col-span-4 lg:col-span-3 lg:col-start-7">
              <Text variant="overline" tone="accent-dark">
                Explore
              </Text>
              <ul className="mt-[var(--space-2)] flex flex-col gap-[var(--space-1)]">
                <li>
                  <Link
                    href="/#seasons-special"
                    className="type-small inline-flex min-h-[var(--size-touch-min)] items-center gap-[0.375rem] text-[var(--color-festive-gold-on-dark)] hover:text-[var(--color-ink-on-dark)]"
                  >
                    <FestiveStar className="text-[0.8rem]" />
                    <span>Season&apos;s Special</span>
                  </Link>
                </li>
                <li>
                  <Link
                    href="/rooms"
                    className="type-small inline-flex min-h-[var(--size-touch-min)] items-center text-[var(--color-ink-muted-on-dark)] hover:text-[var(--color-ink-on-dark)]"
                  >
                    Rooms &amp; Suites
                  </Link>
                </li>
                <li>
                  <Link
                    href="/menu"
                    className="type-small inline-flex min-h-[var(--size-touch-min)] items-center text-[var(--color-ink-muted-on-dark)] hover:text-[var(--color-ink-on-dark)]"
                  >
                    The Kitchen Menu
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#gallery"
                    className="type-small inline-flex min-h-[var(--size-touch-min)] items-center text-[var(--color-ink-muted-on-dark)] hover:text-[var(--color-ink-on-dark)]"
                  >
                    Property Gallery
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#contact"
                    className="type-small inline-flex min-h-[var(--size-touch-min)] items-center text-[var(--color-ink-muted-on-dark)] hover:text-[var(--color-ink-on-dark)]"
                  >
                    Location &amp; Enquiries
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-4 md:col-span-4 lg:col-span-3">
              <Text variant="overline" tone="accent-dark">
                Address &amp; Hours
              </Text>
              <address className="type-small mt-[var(--space-2)] space-y-[var(--space-1)] not-italic text-[var(--color-ink-muted-on-dark)]">
                <p className="flex items-start gap-[var(--space-1)]">
                  <Icon name="location" className="mt-[4px] text-[var(--color-accent-on-dark)]" />
                  <span>
                    Plot 4 Sam Okoli Drive, Along Egbu-Naze, Ogbo-osisi Road, Owerri, Imo State,
                    Nigeria
                  </span>
                </p>
                <p className="flex items-center gap-[var(--space-1)]">
                  <Icon name="directions" className="text-[var(--color-accent-on-dark)]" />
                  <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[var(--size-touch-min)] items-center underline decoration-[var(--color-border-on-dark)] underline-offset-4 hover:text-[var(--color-ink-on-dark)]"
                  >
                    Get Directions (Google Maps)
                  </a>
                </p>
                <p className="flex items-center gap-[var(--space-1)]">
                  <Icon name="clock" className="text-[var(--color-accent-on-dark)]" />
                  <span>Front desk 24/7 · Kitchen 24hrs</span>
                </p>
                <p className="flex items-center gap-[var(--space-1)]">
                  <Icon name="phone" className="text-[var(--color-accent-on-dark)]" />
                  <a
                    href="tel:+2348133238280"
                    className="tabular-price hover:text-[var(--color-ink-on-dark)]"
                  >
                    08133238280
                  </a>
                </p>
                <p className="flex items-start gap-[var(--space-1)]">
                  <Icon name="phone" className="mt-[4px] text-[var(--color-accent-on-dark)]" />
                  <span>
                    To talk to a Manager call -{" "}
                    <a
                      href="tel:+2348088853119"
                      className="tabular-price hover:text-[var(--color-ink-on-dark)]"
                    >
                      08088853119
                    </a>
                  </span>
                </p>
                <p className="flex items-start gap-[var(--space-1)]">
                  <Icon name="phone" className="mt-[4px] text-[var(--color-accent-on-dark)]" />
                  <span>
                    Or for Complaints -{" "}
                    <a
                      href="tel:+2348111233311"
                      className="tabular-price hover:text-[var(--color-ink-on-dark)]"
                    >
                      08111233311
                    </a>
                  </span>
                </p>
                <p className="flex items-center gap-[var(--space-1)]">
                  <Icon name="envelope" className="text-[var(--color-accent-on-dark)]" />
                  <span>reservations@brownsugarhotel.com</span>
                </p>
              </address>
            </div>
          </Grid>

          <div className="mt-[var(--space-4)] flex flex-col justify-between gap-[var(--space-2)] sm:flex-row sm:items-center">
            <Text variant="caption" tone="muted-dark">
              © {year} Brown Sugar Hotel &amp; Apartment, Owerri.
            </Text>
            <Text variant="caption" tone="muted-dark">
              Prices in ₦ · Check-in 14:00 · Check-out 12:00
            </Text>
          </div>
        </Container>
      </div>
    </footer>
  );
}
