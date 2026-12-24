-- Ensure any remaining "Uha Soup" menu rows (including POS-synced variants) are renamed to "Oha Soup".

DELETE FROM "menu_items" AS legacy
WHERE (
  legacy."name" ~* '\yuha\s+soup\y'
  OR LOWER(TRIM(legacy."name")) = 'uha'
)
AND EXISTS (
  SELECT 1
  FROM "menu_items" AS canonical
  WHERE canonical."category_id" = legacy."category_id"
    AND canonical."id" <> legacy."id"
    AND LOWER(TRIM(canonical."name")) = 'oha soup'
);

UPDATE "menu_items"
SET
  "name" = CASE
    WHEN LOWER(TRIM("name")) = 'uha' THEN 'Oha Soup'
    ELSE regexp_replace("name", '\yuha\s+soup\y', 'Oha Soup', 'gi')
  END,
  "updated_at" = now()
WHERE "name" ~* '\yuha\s+soup\y'
   OR LOWER(TRIM("name")) = 'uha';

UPDATE "menu_items" AS target
SET
  "slug" = regexp_replace(target."slug", '--uha-soup$', '--oha-soup'),
  "updated_at" = now()
WHERE target."slug" ~ '--uha-soup$'
  AND NOT EXISTS (
    SELECT 1
    FROM "menu_items" AS conflict
    WHERE conflict."slug" = regexp_replace(target."slug", '--uha-soup$', '--oha-soup')
      AND conflict."id" <> target."id"
  );
