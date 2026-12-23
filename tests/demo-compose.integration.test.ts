import { describe, expect, it } from 'vitest';

describe.skipIf(process.env.MV_TEST_P0_COMPOSE !== '1')('bản demo Compose P0', () => {
  it('serves readiness and the seeded catalog on its isolated port', async () => {
    const base = `http://127.0.0.1:${process.env.MV_P0_APP_PORT || '35444'}`;
    const readiness = await fetch(`${base}/api/health/ready`);
    expect(readiness.status).toBe(200);
    const catalog = await fetch(`${base}/tim-kiem?q=com`);
    expect(catalog.status).toBe(200);
    expect(await catalog.text()).toContain('Cốm Hà Nội');
  });
});
