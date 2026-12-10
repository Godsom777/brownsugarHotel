-- Describe Prestige 1 as a one-bedroom apartment on databases that were already seeded.
UPDATE "rooms"
SET
  "tagline" = 'A one-bedroom apartment with a king bedroom and separate sitting lounge.',
  "description" = 'A one-bedroom apartment pairing a quiet king bedroom with a separate sitting lounge—ideal for hosting a quick meeting or dinner in.',
  "bed_config" = '1-Bedroom Apartment',
  "updated_at" = now()
WHERE "slug" = 'prestige-1';
