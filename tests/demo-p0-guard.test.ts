import { describe, expect, it } from 'vitest';
import { demoDatabaseUrl } from '../scripts/demo-p0-guard';

const valid = { APP_ENV: 'demo', POSTGRES_DB: 'mienviet_p0_demo', POSTGRES_PORT: '55444', DATABASE_URL: 'postgresql://mienviet:mienviet_local@127.0.0.1:55444/mienviet_p0_demo' };
describe('P0 demo database guard', () => {
  it('accepts only the dedicated local demo database', () => {
    expect(demoDatabaseUrl(valid)).toBe(valid.DATABASE_URL);
    for (const change of [
      { APP_ENV: 'production' }, { POSTGRES_PORT: '55445' }, { POSTGRES_DB: 'mienviet_dev' },
      { DATABASE_URL: 'postgresql://mienviet@localhost:55444/mienviet_p0_demo' },
      { DATABASE_URL: 'postgresql://mienviet@127.0.0.1:55432/mienviet_p0_demo' },
      { DATABASE_URL: 'postgresql://mienviet@127.0.0.1:55444/mienviet_dev' },
      { DATABASE_URL: 'https://127.0.0.1:55444/mienviet_p0_demo' },
      { DATABASE_URL: 'bad url' },
    ]) expect(() => demoDatabaseUrl({ ...valid, ...change })).toThrow();
  });
  it('accepts the dedicated Compose service only with explicit demo configuration', () => {
    const compose = { ...valid, MV_P0_COMPOSE: '1', DATABASE_URL: 'postgresql://mienviet:mienviet_local@db:5432/mienviet_p0_demo' };
    expect(demoDatabaseUrl(compose)).toBe(compose.DATABASE_URL);
    expect(() => demoDatabaseUrl({ ...compose, MV_P0_COMPOSE: undefined })).toThrow();
    expect(() => demoDatabaseUrl({ ...compose, DATABASE_URL: compose.DATABASE_URL + '?host=remote' })).toThrow();
  });
  it('accepts an explicitly configured isolated loopback port', () => {
    const alternate = { ...valid, POSTGRES_PORT: '49152', DATABASE_URL: 'postgresql://mienviet@127.0.0.1:49152/mienviet_p0_demo' };
    expect(demoDatabaseUrl(alternate)).toBe(alternate.DATABASE_URL);
  });
});
