import { execFileSync } from 'node:child_process';
import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { confirmBy } from '../src/server/dispatch';
import { checkoutOrders, productCertificates } from '../src/server/schema';

function run(script: string, time: number, args: string[] = []) {
  return execFileSync(process.execPath, ['--require','./tests/support/t65-clock.cjs','--import','tsx',script,...args], {
    env: {...process.env, DATABASE_URL: process.env.TEST_DATABASE_URL, T65_NOW: String(time)}, encoding:'utf8',
  });
}
it('expires an online hold through the production CLI before, at and after expiry', async () => {
  const s = await placed(false, false, 1);
  const deadline = Date.now() + 3600000;
  await db.update(checkoutOrders).set({status:'held_online',expiresAt:new Date(deadline)}).where(eq(checkoutOrders.id,s.id));
  run('scripts/expire-checkout.ts',deadline-1);
  expect((await s.current()).status).toBe('held_online');
  run('scripts/expire-checkout.ts',deadline);
  expect((await s.current()).status).toBe('expired');
  run('scripts/expire-checkout.ts',deadline+1);
  expect((await s.current()).status).toBe('expired');
},30000);
it('runs production confirmation and completion sweeps at the exact deadline', async () => {
  const s = await placed(true, false, 1);
  const deadline = +(await confirmBy(db,await s.current()));
  run('scripts/order-tick.ts',deadline-1);
  expect((await s.current()).status).toBe('held_cod');
  run('scripts/order-tick.ts',deadline);
  expect((await s.current()).status).toBe('cancelled');
  run('scripts/order-tick.ts',deadline+1);
  expect((await s.current()).status).toBe('cancelled');
  const delivered = await placed(false,false,1);
  const end = Date.now()+72*3600000;
  await db.update(checkoutOrders).set({status:'delivered',deliveredAt:new Date(end-72*3600000)}).where(eq(checkoutOrders.id,delivered.id));
  run('scripts/settle-orders.ts',end-1,['complete']);
  expect((await delivered.current()).status).toBe('delivered');
  run('scripts/settle-orders.ts',end,['complete']);
  expect((await delivered.current()).status).toBe('completed');
  run('scripts/settle-orders.ts',end+1,['complete']);
  expect((await delivered.current()).completedAt?.getTime()).toBe(end);
},30000);
it('runs OCOP review through its production CLI before, at and after certificate expiry', async () => {
  const s = await placed(false,false,1);
  const deadline = Date.now()+3600000;
  const cert = `T65-${crypto.randomUUID()}`;
  await db.insert(productCertificates).values({product:s.product.id,certificate:cert,stars:3,startsAt:new Date(deadline-86400000),expiresAt:new Date(deadline)});
  const order = await s.current();
  const snapshot = {...order.snapshot, lines:order.snapshot.lines.map(line => ({...line,ocop:{certificate:cert,stars:3,expiresAt:new Date(deadline).toISOString()}}))};
  await db.update(checkoutOrders).set({snapshot}).where(eq(checkoutOrders.id,s.id));
  run('scripts/review-ocop-orders.ts',deadline-1);
  expect((await s.current()).ocopStage).toBeNull();
  run('scripts/review-ocop-orders.ts',deadline);
  expect((await s.current()).ocopStage).toBe('waiting');
  run('scripts/review-ocop-orders.ts',deadline+1);
  expect((await s.current()).ocopStage).toBe('waiting');
},30000);
