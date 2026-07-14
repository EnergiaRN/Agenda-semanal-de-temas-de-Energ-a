import { sql } from "drizzle-orm";
import { index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const weeks = sqliteTable("weeks", {
  id: text("id").primaryKey(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  label: text("label").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [uniqueIndex("weeks_start_date_idx").on(table.startDate)]);

export const topics = sqliteTable("topics", {
  id: text("id").primaryKey(),
  weekId: text("week_id").notNull().references(() => weeks.id, { onDelete: "cascade" }),
  scheduledDate: text("scheduled_date").notNull(),
  dayLabel: text("day_label").notNull(),
  area: text("area").notNull(),
  title: text("title").notNull(),
  status: text("status").notNull().default("Planificado"),
  origin: text("origin").notNull().default("Planificado"),
  source: text("source"),
  notes: text("notes"),
  publishedUrl: text("published_url"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("topics_week_idx").on(table.weekId),
  index("topics_area_idx").on(table.area),
  uniqueIndex("topics_week_date_title_idx").on(table.weekId, table.scheduledDate, table.title),
]);

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
