import { sql } from 'drizzle-orm';
import {
  uniqueIndex,
  integer,
  jsonb,
  serial,
  pgTable,
  text,
  timestamp,
  uuid,
  boolean,
} from 'drizzle-orm/pg-core';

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
export const customerAddresses = pgTable('customer_address', {
  id: uuid().defaultRandom().primaryKey(),
  owner: uuid().notNull().references(() => users.id),
  category: text().notNull(),
  address: text().notNull(),
  isDefault: boolean().notNull().default(false),
}, (t) => [uniqueIndex('one_default_customer_address').on(t.owner).where(sql`${t.isDefault}`)]);

export const phoneChecks = pgTable('customer_phone', {
  owner: uuid().primaryKey().references(() => users.id),
  phone: text().notNull(),
  codeHash: text(),
  expires: timestamp({ withTimezone: true }),
  verifiedAt: timestamp({ withTimezone: true }),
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
export const invitations = pgTable(
  'shop_invitation',
  {
    id: uuid().defaultRandom().primaryKey(),
    shop: uuid()
      .notNull()
      .references(() => shops.id),
    member: uuid()
      .notNull()
      .references(() => users.id),
    role: text().notNull(),
    status: text().notNull(),
  },
  (t) => [
    uniqueIndex('one_active_shop')
      .on(t.member)
      .where(sql`${t.status} = 'active'`),
  ],
);
