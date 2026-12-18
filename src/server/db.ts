import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

export function connectDb(connectionString = process.env.DATABASE_URL) {
  if (!connectionString) throw new Error('Thiếu DATABASE_URL.');
  const pool = new Pool({ connectionString, connectionTimeoutMillis: 2000, query_timeout: 3000 });
  return { db: drizzle(pool), close: () => pool.end() };
}
