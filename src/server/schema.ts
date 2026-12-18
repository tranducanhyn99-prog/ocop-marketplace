import { pgTable, text, timestamp, uuid, boolean } from 'drizzle-orm/pg-core';

export const readinessChecks = pgTable('readiness_check', {
  id: text().primaryKey(),
  message: text().notNull(),
});

export const users = pgTable('mv_user', {
  id: uuid().defaultRandom().primaryKey(),
  email: text().unique().notNull(),
  password: text(),
  verified: boolean().default(false).notNull(),
  google: text().unique(),
  platform: text(),
});
export const keys = pgTable('mv_key', {
  digest: text().primaryKey(),
  userId: uuid()
    .references(() => users.id)
    .notNull(),
  kind: text().notNull(),
  expires: timestamp({ withTimezone: true }).notNull(),
});
