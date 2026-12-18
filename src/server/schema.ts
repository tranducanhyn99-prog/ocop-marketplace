import { pgTable, text } from 'drizzle-orm/pg-core';

export const readinessChecks = pgTable('readiness_check', {
  id: text().primaryKey(),
  message: text().notNull(),
});
