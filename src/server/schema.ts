import { integer, jsonb, serial, pgTable, text, timestamp, uuid, boolean } from 'drizzle-orm/pg-core';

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
export const applications = pgTable('seller_application', {
  id: serial().primaryKey(),
  owner: uuid()
    .notNull()
    .references(() => users.id),
  state: text().notNull(),
  profile: jsonb().$type<Record<string, string>>().notNull(),
  files: jsonb().$type<Record<string, { key: string; size: number; type: string }>>().notNull(),
  created: timestamp({ withTimezone: true }).defaultNow().notNull(),
  reason: text(),
});
export const shops = pgTable('mv_shop', {
  id: uuid().defaultRandom().primaryKey(),
  owner: uuid()
    .notNull()
    .unique()
    .references(() => users.id),
  registration: text().notNull().unique(),
  application: integer()
    .notNull()
    .references(() => applications.id),
});
export const events = pgTable('mv_event', {
  id: serial().primaryKey(),
  actor: uuid()
    .notNull()
    .references(() => users.id),
  role: text().notNull(),
  target: text().notNull(),
  before: text().notNull(),
  after: text().notNull(),
  reason: text().notNull(),
  result: text().default('success').notNull(),
  at: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
