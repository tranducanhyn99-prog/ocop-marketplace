import { config } from 'dotenv';
import { afterAll } from 'vitest';
import { connectDb } from '../src/server/db';
const url =
  process.env.TEST_DATABASE_URL ||
  config({ path: '.env.test.local', processEnv: {}, quiet: true }).parsed?.DATABASE_URL;
if (!url) throw Error('Thiếu PostgreSQL test');
const pool = connectDb(url);
export const db = pool.db;
export const email = () => crypto.randomUUID() + '@example.org';
afterAll(pool.close);
