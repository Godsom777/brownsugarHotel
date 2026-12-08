-- Describe Prestige 3 as a two-bedroom apartment on databases that were already seeded.
UPDATE "rooms"
SET
  "tagline" = 'Our two-bedroom apartment, with maximum space and privacy.',
  "description" = 'A two-bedroom apartment with a private lounge, dining area, and dedicated front-desk support throughout your stay.',
  "bed_config" = '2-Bedroom Apartment',
  "amenities" = '["Private lounge & dining area","Two bedrooms","Dual-vanity bath suite","Priority kitchen, bar & transfers","24-hour power & AC"]',
  "updated_at" = now()
WHERE "slug" = 'prestige-3';
