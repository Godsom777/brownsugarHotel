-- Apply kitchen menu updates on databases that were already seeded.

-- 1. Rename Uha Soup -> Oha Soup (Soups and Swallow)
DELETE FROM "menu_items"
WHERE "slug" = 'soups-and-swallow--uha-soup'
  AND EXISTS (SELECT 1 FROM "menu_items" WHERE "slug" = 'soups-and-swallow--oha-soup');

UPDATE "menu_items"
SET
  "slug" = 'soups-and-swallow--oha-soup',
  "name" = 'Oha Soup',
  "updated_at" = now()
WHERE "slug" = 'soups-and-swallow--uha-soup';

-- 2. Rename Big Legend -> Small Legend (Drinks), keeping price unchanged
DELETE FROM "menu_items"
WHERE "slug" = 'drinks--big-legend'
  AND EXISTS (SELECT 1 FROM "menu_items" WHERE "slug" = 'drinks--small-legend');

UPDATE "menu_items"
SET
  "slug" = 'drinks--small-legend',
  "name" = 'Small Legend',
  "description" = 'Chilled small bottle of Legend Extra Stout.',
  "updated_at" = now()
WHERE "slug" = 'drinks--big-legend';

-- 3. Remove Snooker from Drinks, Round Bread (Large) from Bread, Sharwarma from Proteins, and Shisha from Spirits
DELETE FROM "menu_items"
WHERE "slug" IN (
  'drinks--snooker',
  'bread--round-bread-large',
  'proteins--sharwarma',
  'spirits--shisha'
);

-- 4. Add Shisha and BBQ Fish and Noodles to Specials
INSERT INTO "menu_items" (
  "slug", "category_id", "name", "description", "price_naira",
  "dietary_tags", "is_available", "is_featured", "sort_order"
)
SELECT
  v."slug", c."id", v."name", v."description", v."price_naira",
  v."dietary_tags"::jsonb, true, v."is_featured", v."sort_order"
FROM "menu_categories" c
CROSS JOIN (
  VALUES
    (
      'specials--shisha',
      'Shisha',
      'Aromatic lounge shisha service.',
      5000,
      '[]',
      false,
      190
    ),
    (
      'specials--bbq-fish-and-noodles',
      'BBQ Fish and Noodles',
      'Charcoal-grilled spiced whole fish served alongside stir-fried noodles.',
      25000,
      '["spicy","signature"]',
      true,
      200
    )
) AS v("slug", "name", "description", "price_naira", "dietary_tags", "is_featured", "sort_order")
WHERE c."slug" = 'specials'
ON CONFLICT ("slug") DO UPDATE SET
  "category_id" = EXCLUDED."category_id",
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "price_naira" = EXCLUDED."price_naira",
  "dietary_tags" = EXCLUDED."dietary_tags",
  "is_available" = EXCLUDED."is_available",
  "is_featured" = EXCLUDED."is_featured",
  "sort_order" = EXCLUDED."sort_order",
  "updated_at" = now();

-- 5. Add popular Spirits
INSERT INTO "menu_items" (
  "slug", "category_id", "name", "description", "price_naira",
  "dietary_tags", "is_available", "is_featured", "sort_order"
)
SELECT
  v."slug", c."id", v."name", v."description", v."price_naira",
  v."dietary_tags"::jsonb, true, v."is_featured", v."sort_order"
FROM "menu_categories" c
CROSS JOIN (
  VALUES
    (
      'spirits--smirnoff-vodka-no-21-red-1l',
      'Smirnoff Vodka No. 21 Red (1L)',
      'Triple-distilled classic red-label vodka bottle (1L).',
      25000,
      '["gluten-free"]',
      false,
      50
    ),
    (
      'spirits--ciroc-vodka-1l',
      'Cîroc Vodka (1L)',
      'Ultra-premium vodka distilled from fine French grapes (1L).',
      45000,
      '["gluten-free","signature"]',
      true,
      60
    ),
    (
      'spirits--gordon-s-london-dry-gin-70cl',
      'Gordon''s London Dry Gin (70cl)',
      'Crisp juniper-forward classic London dry gin bottle (70cl).',
      20485,
      '["gluten-free"]',
      false,
      70
    ),
    (
      'spirits--gordon-s-moringa-citrus-blend-gin-75cl',
      'Gordon''s Moringa Citrus Blend Gin (75cl)',
      'Refreshing gin infused with moringa and citrus notes (75cl).',
      6380,
      '["gluten-free"]',
      false,
      80
    ),
    (
      'spirits--sierra-tequila-blanco-70cl',
      'Sierra Tequila Blanco (70cl)',
      'Clear agave tequila bottle served chilled with lime (70cl).',
      15000,
      '["gluten-free"]',
      false,
      90
    ),
    (
      'spirits--don-julio-tequila-blanco-75cl',
      'Don Julio Tequila Blanco (75cl)',
      'Premium 100% blue Weber agave blanco tequila bottle (75cl).',
      135000,
      '["gluten-free","signature"]',
      true,
      100
    ),
    (
      'spirits--bacardi-carta-blanca-white-rum-75cl',
      'Bacardi Carta Blanca White Rum (75cl)',
      'Light, smooth oak-aged white rum bottle (75cl).',
      15300,
      '["gluten-free"]',
      false,
      110
    ),
    (
      'spirits--seaman-s-aromatic-schnapps-75cl',
      'Seaman''s Aromatic Schnapps (75cl)',
      'Smooth aromatic Nigerian celebration schnapps bottle (75cl).',
      4640,
      '["gluten-free"]',
      false,
      120
    )
) AS v("slug", "name", "description", "price_naira", "dietary_tags", "is_featured", "sort_order")
WHERE c."slug" = 'spirits'
ON CONFLICT ("slug") DO UPDATE SET
  "category_id" = EXCLUDED."category_id",
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "price_naira" = EXCLUDED."price_naira",
  "dietary_tags" = EXCLUDED."dietary_tags",
  "is_available" = EXCLUDED."is_available",
  "is_featured" = EXCLUDED."is_featured",
  "sort_order" = EXCLUDED."sort_order",
  "updated_at" = now();

-- 6. Add Big Amarula and Small Amarula to Cream
INSERT INTO "menu_items" (
  "slug", "category_id", "name", "description", "price_naira",
  "dietary_tags", "is_available", "is_featured", "sort_order"
)
SELECT
  v."slug", c."id", v."name", v."description", v."price_naira",
  v."dietary_tags"::jsonb, true, v."is_featured", v."sort_order"
FROM "menu_categories" c
CROSS JOIN (
  VALUES
    (
      'cream--big-amarula',
      'Big Amarula',
      'Full-size bottle of rich South African marula fruit cream liqueur.',
      15000,
      '["vegetarian","gluten-free"]',
      false,
      20
    ),
    (
      'cream--small-amarula',
      'Small Amarula',
      'Small bottle of rich South African marula fruit cream liqueur.',
      5000,
      '["vegetarian","gluten-free"]',
      false,
      30
    )
) AS v("slug", "name", "description", "price_naira", "dietary_tags", "is_featured", "sort_order")
WHERE c."slug" = 'cream'
ON CONFLICT ("slug") DO UPDATE SET
  "category_id" = EXCLUDED."category_id",
  "name" = EXCLUDED."name",
  "description" = EXCLUDED."description",
  "price_naira" = EXCLUDED."price_naira",
  "dietary_tags" = EXCLUDED."dietary_tags",
  "is_available" = EXCLUDED."is_available",
  "is_featured" = EXCLUDED."is_featured",
  "sort_order" = EXCLUDED."sort_order",
  "updated_at" = now();
