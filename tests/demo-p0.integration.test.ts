import { execFileSync } from 'node:child_process';
import { Client } from 'pg';
import { describe, expect, it } from 'vitest';

const env = { ...process.env, APP_ENV: 'demo', POSTGRES_DB: 'mienviet_p0_demo', DATABASE_URL: 'postgresql://mienviet:mienviet_local@127.0.0.1:55444/mienviet_p0_demo' };
// Explicit opt-in: this test resets the dedicated local P0 database twice.
describe.skipIf(process.env.MV_TEST_P0_RESET !== '1')('P0 demo reset', () => {
  it('rebuilds the same counts and financial totals after repeated reset', async () => {
    const client = new Client({ connectionString: env.DATABASE_URL });
    await client.connect();
    try {
      const snapshots = [];
      for (let i = 0; i < 2; i++) {
        execFileSync('node', ['--import', 'tsx', 'scripts/demo-p0-reset.ts'], { env, stdio: 'pipe' });
        const result = await client.query(`select (select count(*)::int from mv_shop) shops,
          (select count(*)::int from catalog_product) products,
          (select count(*)::int from checkout_order) orders,
          (select count(*)::int from inventory_lot) lots,
          (select coalesce(sum(captured),0)::int from checkout_order) captured,
          (select count(*)::int from inventory_lot l where l."receivedQuantity" <> l.quantity + coalesce((select sum(s.quantity) from checkout_shipped_lot s where s.lot = l.id),0)) inconsistent_lots`);
        snapshots.push(result.rows[0]);
      }
      expect(snapshots[0]).toEqual(snapshots[1]);
      expect(snapshots[0]).toMatchObject({ shops: 15, products: 90, orders: 200, captured: 10000000, inconsistent_lots: 0 });
    } finally { await client.end(); }
  }, 120000);
});
