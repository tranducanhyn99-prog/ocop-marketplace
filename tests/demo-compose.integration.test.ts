import { describe, expect, it } from 'vitest';

describe.skipIf(process.env.MV_TEST_P0_COMPOSE !== '1')('bản demo Compose P0', () => {
  it('serves readiness and the seeded catalog on its isolated port', async () => {
    const readiness = await fetch('http://127.0.0.1:35444/api/health/ready');
    expect(readiness.status).toBe(200);
    const catalog = await fetch('http://127.0.0.1:35444/tim-kiem?q=com');
    expect(catalog.status).toBe(200);
    expect(await catalog.text()).toContain('Cốm Hà Nội');
  });
});
