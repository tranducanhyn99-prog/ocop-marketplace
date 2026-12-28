import { execFileSync } from 'node:child_process';
import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { db } from './fixture';
import { confirmBy } from '../src/server/dispatch';
import { placed } from './placed';
import { checkoutOrders, events, refunds, settlementItems, settlementPayouts, settlementPeriods } from '../src/server/schema';

it('persists a refund and settlement across independent process restarts and replays', async () => {
  const s = await placed(false, false, 2);
  const past = new Date(Date.now() - 30 * 86400000);
  await db.update(checkoutOrders).set({status:'completed', deliveredAt:past, completedAt:past, codCapturedAt:past, captured:20000}).where(eq(checkoutOrders.id,s.id));
  const [refund] = await db.insert(refunds).values({order:s.id,key:`restart:${crypto.randomUUID()}`,method:'cod',goods:10000,shipping:0,reason:'Kiểm thử'}).returning();
  const periods = await db.select().from(settlementPeriods);
  const latest = periods.map(p => p.cutoff).sort().at(-1);
  const payoutAt = new Date(Math.max(Date.now()+14*86400000, latest ? Date.parse(latest+'T12:00:00Z')+7*86400000 : 0)).toISOString();
  const run = (action:string) => execFileSync(process.execPath,['--import','tsx','tests/support/t65-restart-worker.ts',action,s.shop.id,refund.id,action === 'payout' ? payoutAt : s.owner.id],{env:{...process.env,DATABASE_URL:process.env.TEST_DATABASE_URL},encoding:'utf8'});
  run('refund');
  run('refund');
  expect(await db.select().from(refunds).where(eq(refunds.id,refund.id))).toMatchObject([{status:'completed',goods:10000}]);
  expect(await db.select().from(events).where(eq(events.target,`refund/${refund.id}`))).toHaveLength(1);
  // Refund completion is after the current weekly cutoff; use a future cutoff in the worker.
  run('payout');
  run('payout');
  expect(await db.select().from(settlementItems).where(eq(settlementItems.shop,s.shop.id))).toMatchObject([{goods:10000,commission:300,net:9700}]);
  expect(await db.select().from(settlementPayouts).where(eq(settlementPayouts.shop,s.shop.id))).toMatchObject([{net:9700,paid:9700,carry:0}]);
}, 30000);

it('runs the completion task immediately before, at, and after its 72-hour deadline', async () => {
  const s = await placed(false, false, 1);
  const delivered = new Date();
  const deadline = +delivered + 72*3600000;
  await db.update(checkoutOrders).set({status:'delivered',deliveredAt:delivered}).where(eq(checkoutOrders.id,s.id));
  const run = (time:number) => execFileSync(process.execPath,['--import','tsx','tests/support/t65-restart-worker.ts','complete',new Date(time).toISOString()],{env:{...process.env,DATABASE_URL:process.env.TEST_DATABASE_URL},encoding:'utf8'});
  run(deadline-1);
  expect((await s.current()).status).toBe('delivered');
  run(deadline);
  expect((await s.current()).status).toBe('completed');
  run(deadline+1);
  expect((await s.current()).completedAt?.getTime()).toBe(deadline);
}, 30000);


it('runs confirmation timeout immediately before, at, and after its deadline', async () => {
  const s = await placed(true, false, 1);
  const deadline = +(await confirmBy(db,await s.current()));
  const run = (time:number) => execFileSync(process.execPath,['--import','tsx','tests/support/t65-restart-worker.ts','tick',s.id,new Date(time).toISOString()],{env:{...process.env,DATABASE_URL:process.env.TEST_DATABASE_URL},encoding:'utf8'});
  run(deadline-1);
  expect((await s.current()).status).toBe('held_cod');
  run(deadline);
  expect((await s.current()).status).toBe('cancelled');
  run(deadline+1);
  expect((await s.current()).status).toBe('cancelled');
}, 30000);
