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

import { users } from '../src/server/schema';
export async function buyer(email: string, platform?: string) {
  return (await db.insert(users).values({ email, verified: true, platform }).returning())[0];
}
export function sample() {
  return {
    kind: 'HTX',
    name: 'Mẫu',
    registration: crypto.randomUUID(),
    agent: 'An',
    place: 'Huế',
    bank: 'demo',
    members: 'An',
    direct: 'yes',
    demo: 'yes',
  };
}

export function files() {
  const f = new FormData();
  f.set('origin', new File(['demo'], 'demo.txt', { type: 'text/plain' }));
  f.set('photo', new File(['demo'], 'demo.png', { type: 'image/png' }));
  return f;
}
