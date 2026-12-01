import { Container, Grid } from "@/components/layout";
import { HeroVisualStage } from "@/components/three/HeroVisualStage";
import { ButtonLink, Heading, Icon, Text } from "@/components/ui";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="surface-grain border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] pt-[var(--space-6)] pb-[var(--space-8)] md:pt-[var(--space-8)] md:pb-[var(--space-12)]"
    >
      <div className="relative z-10">
        <Container>
          <Grid className="items-stretch">
            {/* Asymmetric Left Editorial Rail (DOM-first for SEO & Screen Readers) */}
            <div className="col-span-4 flex flex-col justify-between md:col-span-8 lg:col-span-6 lg:pr-[var(--space-4)]">
              <div>
                <Text variant="overline" tone="accent">
                  Egbu, Owerri North · Boutique Hotel &amp; Kitchen
                </Text>

                <Heading
                  as="h1"
                  level="display"
                  id="hero-heading"
                  className="mt-[var(--space-3)] text-[var(--color-ink-primary)]"
                >
                  Quiet rooms, warm stone, and a table set till late.
                </Heading>

                <Text variant="body-lg" tone="secondary" className="mt-[var(--space-3)]">
                  Set back along the calm green corridor of Egbu in Owerri North, Brown Sugar Hotel
                  brings together unhurried rooms, tactile hardwood craft, and an all-day kitchen
                  celebrating Owerri classics and slow-fired roasts.
                </Text>

                <div className="mt-[var(--space-5)] flex flex-wrap items-center gap-[var(--space-2)]">
                  <ButtonLink href="/#contact" variant="primary">
                    <span>Enquire for a Stay</span>
                    <Icon name="arrow-right" />
                  </ButtonLink>
                  <ButtonLink href="/#kitchen" variant="secondary">
                    <Icon name="utensils" />
                    <span>Explore the Kitchen</span>
                  </ButtonLink>
                </div>
              </div>

              {/* Quiet Hospitality Index Strip */}
              <dl className="mt-[var(--space-6)] grid grid-cols-2 gap-[var(--space-3)] border-t border-[var(--color-border-subtle)] pt-[var(--space-3)] sm:grid-cols-3">
                <div>
                  <dt className="type-overline text-[var(--color-ink-secondary)]">Check-In</dt>
                  <dd className="tabular-price type-small mt-[var(--space-0-5)] font-medium text-[var(--color-ink-primary)]">
                    14:00 WAT
                  </dd>
                </div>
                <div>
                  <dt className="type-overline text-[var(--color-ink-secondary)]">The Kitchen</dt>
                  <dd className="tabular-price type-small mt-[var(--space-0-5)] font-medium text-[var(--color-ink-primary)]">
                    07:00 – 23:00
                  </dd>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <dt className="type-overline text-[var(--color-ink-secondary)]">Location</dt>
                  <dd className="type-small mt-[var(--space-0-5)] font-medium text-[var(--color-ink-primary)]">
                    Egbu, Owerri North
                  </dd>
                </div>
              </dl>
            </div>

            {/* Asymmetric Right Frame: Static Poster + Lazy Client-Only Demerara Crystal 3D Study */}
            <div className="col-span-4 md:col-span-8 lg:col-span-6">
              <HeroVisualStage />
            </div>
          </Grid>
        </Container>
      </div>
    </section>
  );
}
