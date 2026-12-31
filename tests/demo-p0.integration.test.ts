import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from 'pg';
import { describe, expect, it } from 'vitest';
import { connectDb } from '../src/server/db';
import { checkoutLotBalances } from '../src/server/checkout';
import { reviewOcopOrders } from '../src/server/after-sales';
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
          (select count(*)::int from seller_application where profile->>'kind'='HTX') cooperatives,
          (select count(*)::int from seller_application where profile->>'kind'='Cơ sở sản xuất') independent,
          (select count(distinct profile->>'province')::int from seller_application) provinces,
          (select sum("receivedQuantity")::int from inventory_lot) received,
          (select sum(quantity)::int from inventory_lot) stock,
          (select sum(quantity)::int from checkout_shipped_lot) shipped,
          (select sum(quantity)::int from checkout_hold) held,
          (select count(*)::int from catalog_product) products,
          (select count(*)::int from checkout_order) orders,
          (select count(*)::int from inventory_lot) lots,
          (select coalesce(sum(captured),0)::int from checkout_order) captured,
          (select count(*)::int from inventory_lot l where l."receivedQuantity" <> l.quantity + coalesce((select sum(s.quantity) from checkout_shipped_lot s where s.lot = l.id),0)) inconsistent_lots`);
        const catalog = await client.query(`select published->>'name' as name, published->>'photo' as photo,
          profile->>'name' as seller from catalog_product p join mv_shop s on p.shop=s.id
          join seller_application a on a.id=s.application`);
        expect(new Set(catalog.rows.map(row => row.name)).size).toBe(90);
        expect(new Set(catalog.rows.map(row => row.seller)).size).toBe(15);
        for (const {name, photo, seller} of catalog.rows) {
          expect(name + seller).not.toContain('[MÔ PHỎNG]');
          expect(photo).toBeTruthy();
          expect(readFileSync(resolve('public/market', photo + '.webp')).toString('ascii',8,12)).toBe('WEBP');
        }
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
      expect(snapshots[0]).toMatchObject({ shops: 15, cooperatives:10, independent:5, provinces:10, products: 90, orders: 200, lots:91, received:8908, stock:8709, shipped:199, held:1, captured: 10000000, inconsistent_lots: 0 });
    } finally { await client.end(); }
  }, 120000);
  it('replays the seeded pre-handover OCOP deadline without waiting', async () => {
    execFileSync('node', ['--import', 'tsx', 'scripts/demo-p0-reset.ts'], { env, stdio: 'pipe' });
    const client = new Client({connectionString:env.DATABASE_URL});
    const connection = connectDb(env.DATABASE_URL!);
    await client.connect();
    try {
      const found = await client.query(`select o.id from checkout_order o where o.status='allocated' and o.snapshot::text like '%KICH-BAN-OCOP-HET-HAN%'`);
      expect(found.rowCount).toBe(1);
      const id = found.rows[0].id;
      const control = await client.query(`select id, status, captured, "ocopStage", "ocopSince" from checkout_order where status='completed' and snapshot::text like '%KICH-BAN-OCOP-HET-HAN%' order by id limit 1`);
      expect(control.rowCount).toBe(1);
      const sku = (await client.query(`select id from catalog_sku where code='KICH-BAN-OCOP-HET-HAN'`)).rows[0].id;
      expect((await checkoutLotBalances(connection.db,sku))[0].quantity).toBe(97);
      const start = new Date('2026-01-15T00:00:00Z');
      for (const [hours,stage] of [[0,'waiting'],[12,'reminder'],[24,'support']] as const) {
        await reviewOcopOrders(connection.db,new Date(+start + hours*3600000));
        expect((await client.query('select status, "ocopStage" from checkout_order where id=$1',[id])).rows[0]).toEqual({status:'allocated',ocopStage:stage});
      }
      await reviewOcopOrders(connection.db,new Date(+start + 48*3600000));
      await reviewOcopOrders(connection.db,new Date(+start + 48*3600000));
      expect((await client.query('select status, "ocopStage", "ocopSince" from checkout_order where id=$1',[id])).rows[0]).toEqual({status:'cancelled',ocopStage:null,ocopSince:null});
      expect((await checkoutLotBalances(connection.db,sku))[0].quantity).toBe(98);
      expect((await client.query('select goods, shipping from checkout_refund where "order"=$1',[id])).rows).toEqual([{goods:50000,shipping:0}]);
      expect((await client.query('select id, status, captured, "ocopStage", "ocopSince" from checkout_order where id=$1',[control.rows[0].id])).rows).toEqual(control.rows);
    } finally { await client.end(); await connection.close(); }
  },120000);
  it('recovers its private document and refuses collisions before changing the database', async () => {
    const root = mkdtempSync(join(tmpdir(), 'mv-p0-recovery-'));
    const script = resolve('scripts/demo-p0-reset.ts');
    const run = (override = env) => execFileSync(process.execPath, ['--import', pathToFileURL(resolve('node_modules/tsx/dist/loader.mjs')).href, script], {cwd:root,env:override,stdio:'pipe'});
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
