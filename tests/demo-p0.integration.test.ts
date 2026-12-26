import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { Client } from 'pg';
import { describe, expect, it } from 'vitest';
import { demoDocument } from '../scripts/demo-p0-files';

const env = { ...process.env, APP_ENV: 'demo', POSTGRES_DB: 'mienviet_p0_demo', DATABASE_URL: process.env.DATABASE_URL, POSTGRES_PORT: process.env.POSTGRES_PORT };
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
        const scenarios = await client.query(`select code, price from catalog_sku where code like 'KICH-BAN-%' order by code`);
        expect(scenarios.rows).toEqual([
          { code: 'KICH-BAN-CA-PHE', price: 120000 },
          { code: 'KICH-BAN-DAU', price: 230000 },
          { code: 'KICH-BAN-MAT-ONG', price: 200000 },
          { code: 'KICH-BAN-OCOP-HET-HAN', price: 50000 },
          { code: 'KICH-BAN-THU-HOI', price: 50000 },
          { code: 'KICH-BAN-TRANH-TON', price: 230000 },
        ]);
        const stock = await client.query(`select l.quantity from inventory_lot l join catalog_sku s on s.id=l.sku where s.code='KICH-BAN-TRANH-TON'`);
        expect(stock.rows).toEqual([{ quantity: 5 }]);
        const recall = await client.query(`select l.code, count(sl.order)::int orders from inventory_lot l join catalog_sku s on s.id=l.sku left join checkout_shipped_lot sl on sl.lot=l.id where s.code='KICH-BAN-THU-HOI' group by l.code order by l.code`);
        expect(recall.rows).toEqual([{code:'LO-THU-HOI-A',orders:2},{code:'LO-THU-HOI-B',orders:1}]);
        const expired = await client.query(`select count(*)::int n from product_oco_certificate c join catalog_sku s on s.product=c.product where s.code='KICH-BAN-OCOP-HET-HAN' and c."expiresAt" < now()`);
        expect(expired.rows[0].n).toBe(1);
      }
      expect(snapshots[0]).toEqual(snapshots[1]);
      expect(snapshots[0]).toMatchObject({ shops: 15, products: 90, orders: 200, captured: 10000000, inconsistent_lots: 0 });
    } finally { await client.end(); }
  }, 120000);
  it('recovers its private document and refuses collisions before changing the database', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mv-p0-recovery-'));
    const script = resolve('scripts/demo-p0-reset.ts');
    const run = (override = env) => execFileSync(process.execPath, ['--import', resolve('node_modules/tsx/dist/loader.mjs'), script], {cwd:root,env:override,stdio:'pipe'});
    const client = new Client({connectionString:env.DATABASE_URL});
    await client.connect();
    try {
      run();
      const directory = join(root,'.mv-private','files');
      const file = join(directory,demoDocument.key);
      const other = join(directory,'unrelated');
      writeFileSync(other,'keep');
      const userDirectory = join(directory, 'user-uploads');
      mkdirSync(userDirectory);
      const userFile = join(userDirectory, 'user-document.txt');
      writeFileSync(userFile, 'user-created content');
      rmSync(file);
      run();
      expect(readFileSync(file,'utf8')).toBe(demoDocument.content);
      expect(readFileSync(other,'utf8')).toBe('keep');
      expect(readFileSync(userFile,'utf8')).toBe('user-created content');
      writeFileSync(file,'collision');
      const before = (await client.query('select id from mv_shop order by id')).rows;
      expect(() => run()).toThrow();
      expect(readFileSync(file,'utf8')).toBe('collision');
      expect((await client.query('select id from mv_shop order by id')).rows).toEqual(before);
      expect(() => run({...env, APP_ENV:'production'})).toThrow();
      expect((await client.query('select id from mv_shop order by id')).rows).toEqual(before);
    } finally { await client.end(); rmSync(root,{recursive:true,force:true}); }
  },120000);
});
