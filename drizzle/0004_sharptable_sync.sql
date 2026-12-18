-- Add external source/id mapping columns and sync state table for SharpTable menu sync.

ALTER TABLE "menu_categories"
  ADD COLUMN IF NOT EXISTS "external_source" varchar(32),
  ADD COLUMN IF NOT EXISTS "external_id" varchar(160);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_menu_categories_external"
  ON "menu_categories" ("external_source", "external_id")
  WHERE "external_source" IS NOT NULL AND "external_id" IS NOT NULL;

ALTER TABLE "menu_items"
  ADD COLUMN IF NOT EXISTS "external_source" varchar(32),
  ADD COLUMN IF NOT EXISTS "external_id" varchar(160);

CREATE UNIQUE INDEX IF NOT EXISTS "idx_menu_items_external"
  ON "menu_items" ("external_source", "external_id")
  WHERE "external_source" IS NOT NULL AND "external_id" IS NOT NULL;

CREATE TABLE IF NOT EXISTS "integration_sync_state" (
  "provider" varchar(64) PRIMARY KEY NOT NULL,
  "etag" varchar(255),
  "last_delivery_id" varchar(128),
  "last_synced_at" timestamp with time zone,
  "last_status" varchar(32) DEFAULT 'idle' NOT NULL,
  "last_summary" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
