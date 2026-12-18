import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import type { DietaryTag } from "./csv-parser";

export const menuCategories = pgTable(
  "menu_categories",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    externalSource: varchar("external_source", { length: 32 }),
    externalId: varchar("external_id", { length: 160 }),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_menu_categories_sort").on(table.sortOrder)],
);

export const menuItems = pgTable(
  "menu_items",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 200 }).notNull().unique(),
    categoryId: integer("category_id")
      .notNull()
      .references(() => menuCategories.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description").notNull().default(""),
    externalSource: varchar("external_source", { length: 32 }),
    externalId: varchar("external_id", { length: 160 }),
    priceNaira: integer("price_naira").notNull(),
    dietaryTags: jsonb("dietary_tags").$type<DietaryTag[]>().notNull().default([]),
    isAvailable: boolean("is_available").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_menu_items_category").on(table.categoryId),
    index("idx_menu_items_available").on(table.isAvailable),
    index("idx_menu_items_sort").on(table.sortOrder),
  ],
);

export const integrationSyncState = pgTable("integration_sync_state", {
  provider: varchar("provider", { length: 64 }).primaryKey(),
  etag: varchar("etag", { length: 255 }),
  lastDeliveryId: varchar("last_delivery_id", { length: 128 }),
  lastSyncedAt: timestamp("last_synced_at", { withTimezone: true }),
  lastStatus: varchar("last_status", { length: 32 }).notNull().default("idle"),
  lastSummary: jsonb("last_summary").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rooms = pgTable(
  "rooms",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 120 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    tagline: varchar("tagline", { length: 240 }).notNull(),
    description: text("description").notNull(),
    capacityGuests: integer("capacity_guests").notNull().default(2),
    sizeSqm: integer("size_sqm").notNull(),
    bedConfig: varchar("bed_config", { length: 120 }).notNull(),
    ratePerNightNaira: integer("rate_per_night_naira").notNull(),
    amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
    isPlaceholder: boolean("is_placeholder").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_rooms_sort").on(table.sortOrder)],
);

export type EnquiryType = "room" | "dining" | "event";
export type EnquiryStatus = "pending" | "contacted" | "confirmed" | "archived";

export const enquiries = pgTable(
  "enquiries",
  {
    id: serial("id").primaryKey(),
    enquiryType: varchar("enquiry_type", { length: 32 }).$type<EnquiryType>().notNull(),
    guestName: varchar("guest_name", { length: 160 }).notNull(),
    guestEmail: varchar("guest_email", { length: 254 }).notNull(),
    guestPhone: varchar("guest_phone", { length: 40 }).notNull(),
    roomSlug: varchar("room_slug", { length: 120 }),
    checkInDate: varchar("check_in_date", { length: 20 }),
    checkOutDate: varchar("check_out_date", { length: 20 }),
    guestsCount: integer("guests_count").notNull().default(1),
    message: text("message").notNull().default(""),
    status: varchar("status", { length: 32 }).$type<EnquiryStatus>().notNull().default("pending"),
    ipHash: varchar("ip_hash", { length: 128 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_enquiries_status").on(table.status),
    index("idx_enquiries_created_at").on(table.createdAt),
  ],
);

export type AdminRole = "owner" | "manager" | "staff";

export const adminUsers = pgTable("admin_users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 254 }).notNull().unique(),
  name: varchar("name", { length: 160 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 32 }).$type<AdminRole>().notNull().default("staff"),
  isActive: boolean("is_active").notNull().default(true),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const adminSessions = pgTable(
  "admin_sessions",
  {
    id: varchar("id", { length: 128 }).primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    ipHash: varchar("ip_hash", { length: 128 }),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("idx_admin_sessions_user").on(table.userId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actorId: integer("actor_id").references(() => adminUsers.id, { onDelete: "set null" }),
    actorEmail: varchar("actor_email", { length: 254 }).notNull(),
    action: varchar("action", { length: 120 }).notNull(),
    entityType: varchar("entity_type", { length: 64 }).notNull(),
    entityId: varchar("entity_id", { length: 120 }),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    ipHash: varchar("ip_hash", { length: 128 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_audit_logs_entity").on(table.entityType, table.entityId),
    index("idx_audit_logs_created_at").on(table.createdAt),
  ],
);
