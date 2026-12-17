import { config } from 'dotenv';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GET } from '../src/app/api/health/ready/route';

const testEnv = config({ path: '.env.test.local', processEnv: {}, quiet: true });
const testDatabaseUrl = process.env.TEST_DATABASE_URL || testEnv.parsed?.DATABASE_URL;

beforeEach(() => {
  if (!testDatabaseUrl) {
    throw new Error('Cấu hình PostgreSQL kiểm thử bằng .env.test.local hoặc TEST_DATABASE_URL. Xem README.md.');
  }
  vi.stubEnv('DATABASE_URL', testDatabaseUrl);
});

afterEach(() => vi.unstubAllEnvs());

it('reads the seeded readiness record from PostgreSQL', async () => {
  const response = await GET();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    ready: true,
    message: 'Dữ liệu giả lập: PostgreSQL sẵn sàng.',
  });
});

it('returns a safe 503 when PostgreSQL is unreachable', async () => {
  vi.stubEnv('DATABASE_URL', 'postgresql://fake:secret@127.0.0.1:1/fake');
  const response = await GET();
  expect(response.status).toBe(503);
  expect(response.headers.get('cache-control')).toBe('no-store');
  expect(await response.json()).toEqual({ ready: false, message: 'Dữ liệu kiểm tra chưa sẵn sàng.' });
});
