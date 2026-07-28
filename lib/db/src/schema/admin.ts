import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";

// Single-row table — always id = 1, stores bcrypt-hashed admin PIN
export const adminSettingsTable = pgTable("admin_settings", {
  id: serial("id").primaryKey(),
  pinHash: text("pin_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type AdminSettings = typeof adminSettingsTable.$inferSelect;
