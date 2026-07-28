import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { electionsTable } from "./elections";

// Single-row table — always id = 1
export const kioskStateTable = pgTable("kiosk_state", {
  id: serial("id").primaryKey(),
  activeElectionId: integer("active_election_id").references(() => electionsTable.id, { onDelete: "set null" }),
  isLocked: boolean("is_locked").notNull().default(false),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
});

export type KioskState = typeof kioskStateTable.$inferSelect;
