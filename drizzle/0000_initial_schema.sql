CREATE TABLE IF NOT EXISTS "menu_categories" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(120) NOT NULL UNIQUE,
  "name" varchar(120) NOT NULL,
  "description" text,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_menu_categories_sort" ON "menu_categories" ("sort_order");

CREATE TABLE IF NOT EXISTS "menu_items" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(200) NOT NULL UNIQUE,
  "category_id" integer NOT NULL REFERENCES "menu_categories"("id") ON DELETE CASCADE,
  "name" varchar(160) NOT NULL,
  "description" text DEFAULT '' NOT NULL,
  "price_naira" integer NOT NULL CHECK ("price_naira" > 0),
  "dietary_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_available" boolean DEFAULT true NOT NULL,
  "is_featured" boolean DEFAULT false NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_menu_items_category" ON "menu_items" ("category_id");
CREATE INDEX IF NOT EXISTS "idx_menu_items_available" ON "menu_items" ("is_available");
CREATE INDEX IF NOT EXISTS "idx_menu_items_sort" ON "menu_items" ("sort_order");

CREATE TABLE IF NOT EXISTS "rooms" (
  "id" serial PRIMARY KEY NOT NULL,
  "slug" varchar(120) NOT NULL UNIQUE,
  "name" varchar(160) NOT NULL,
  "tagline" varchar(240) NOT NULL,
  "description" text NOT NULL,
  "capacity_guests" integer DEFAULT 2 NOT NULL CHECK ("capacity_guests" > 0),
  "size_sqm" integer NOT NULL CHECK ("size_sqm" > 0),
  "bed_config" varchar(120) NOT NULL,
  "rate_per_night_naira" integer NOT NULL CHECK ("rate_per_night_naira" > 0),
  "amenities" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "is_placeholder" boolean DEFAULT true NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_rooms_sort" ON "rooms" ("sort_order");

CREATE TABLE IF NOT EXISTS "enquiries" (
  "id" serial PRIMARY KEY NOT NULL,
  "enquiry_type" varchar(32) NOT NULL,
  "guest_name" varchar(160) NOT NULL,
  "guest_email" varchar(254) NOT NULL,
  "guest_phone" varchar(40) NOT NULL,
  "room_slug" varchar(120),
  "check_in_date" varchar(20),
  "check_out_date" varchar(20),
  "guests_count" integer DEFAULT 1 NOT NULL CHECK ("guests_count" > 0),
  "message" text DEFAULT '' NOT NULL,
  "status" varchar(32) DEFAULT 'pending' NOT NULL,
  "ip_hash" varchar(128),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_enquiries_status" ON "enquiries" ("status");
CREATE INDEX IF NOT EXISTS "idx_enquiries_created_at" ON "enquiries" ("created_at");

CREATE TABLE IF NOT EXISTS "admin_users" (
  "id" serial PRIMARY KEY NOT NULL,
  "email" varchar(254) NOT NULL UNIQUE,
  "name" varchar(160) NOT NULL,
  "password_hash" text NOT NULL,
  "role" varchar(32) DEFAULT 'staff' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_login_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "admin_sessions" (
  "id" varchar(128) PRIMARY KEY NOT NULL,
  "user_id" integer NOT NULL REFERENCES "admin_users"("id") ON DELETE CASCADE,
  "expires_at" timestamp with time zone NOT NULL,
  "ip_hash" varchar(128),
  "user_agent" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_admin_sessions_user" ON "admin_sessions" ("user_id");

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" serial PRIMARY KEY NOT NULL,
  "actor_id" integer REFERENCES "admin_users"("id") ON DELETE SET NULL,
  "actor_email" varchar(254) NOT NULL,
  "action" varchar(120) NOT NULL,
  "entity_type" varchar(64) NOT NULL,
  "entity_id" varchar(120),
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ip_hash" varchar(128),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_audit_logs_entity" ON "audit_logs" ("entity_type", "entity_id");
CREATE INDEX IF NOT EXISTS "idx_audit_logs_created_at" ON "audit_logs" ("created_at");
