import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { expect, test } from 'vitest';

test('one localhost template covers the app and image tools without credentials', () => {
  const env = parseEnv(readFileSync('.env.example','utf8'));
  const db = new URL(env.DATABASE_URL ?? '');
  expect(db.pathname).toBe('/'+env.POSTGRES_DB);
  expect(db.port).toBe(env.POSTGRES_PORT);
  expect(env.POSTGRES_DB).toBe('mienviet_dev');
  expect(env.GOOGLE_REDIRECT_URI).toBe(env.MV_PUBLIC_ORIGIN+'/api/google');
  expect(env.IMAGE_STORAGE).toBe('local');
  expect(env.MV_VNPAY_SANDBOX).toBe('0');
  for (const key of ['CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET','GOOGLE_CLIENT_SECRET','MV_VNPAY_HASH_SECRET'])
    expect(env[key]).toBe('');
  const {scripts} = JSON.parse(readFileSync('package.json','utf8'));
  for (const cmd of ['images:check','images:sync']) expect(scripts[cmd]).toContain('--env-file-if-exists=.env.local ');
});
