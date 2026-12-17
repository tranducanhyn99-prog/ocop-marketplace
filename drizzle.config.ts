import { defineConfig } from 'drizzle-kit';
import { loadDatabaseEnv } from './scripts/database-env';

loadDatabaseEnv();
const url = process.env.DATABASE_URL;
if (!url) throw new Error('Thiếu DATABASE_URL.');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/server/schema.ts',
  out: './drizzle',
  dbCredentials: { url },
});
