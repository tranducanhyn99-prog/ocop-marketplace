import { config } from 'dotenv';
import { afterEach, expect, it, vi } from 'vitest';
import { GET } from '../src/app/api/health/ready/route';

config({ path: '.env.local', quiet: true });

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
