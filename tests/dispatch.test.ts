import { it, expect } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { orderTick, dispatch, timeline } from '../src/server/dispatch';
import { cancelOrder, caseFeed, completeDeliveredOrders, completeRefund, confirmReceived, createTracking, listRefunds, openCase, resolveCase, returnableQuantities, sellerCaseResponse } from '../src/server/after-sales';
import { checkoutLotBalances } from '../src/server/checkout';
import { closeSettlement, contributions, orderFinance } from '../src/server/finance';
import { desc, eq, sql } from 'drizzle-orm';
import { settlementItems, settlementPeriods, shippedLots } from '../src/server/schema';
it('reminds once at each boundary and cancels just the overdue order with only its captured amount', async () => {
  for (const fresh of [true, false]) {
    const s = await placed(fresh, !fresh);
    const tick = (n: number) => orderTick(db, s.id, s.at(n));
    for (const hour of fresh ? [2, 5] : [12, 22]) await Promise.all([tick(hour), tick(hour)]);
    expect((await timeline(db, s.id)).map((r) => r.kind)).toEqual(['reminder1', 'reminder2']);
    await tick(fresh ? 6 : 24);
    await tick(25);
    expect((await s.current()).status).toBe('cancelled');
    expect((await checkoutLotBalances(db, s.sku.id))[0].quantity).toBe(5);
    expect(await listRefunds(db, s.id)).toHaveLength(fresh ? 0 : 1);
  }
});
it('keeps cancellation until handover and records the actual FEFO lot', async () => {
  const s = await placed();
  await dispatch(db, s.shop.id, s.id, 'confirm', 'c');
  await createTracking(db, s.shop.id, s.id);
  await cancelOrder(db, s.customer.id, s.id);
  await expect(dispatch(db, s.shop.id, s.id, 'ship', 's')).rejects.toThrow();
  const t = await placed();
  await dispatch(db, t.shop.id, t.id, 'confirm', 'c');
  await dispatch(db, t.shop.id, t.id, 'ship', 's');
  expect(await db.select().from(shippedLots).where(eq(shippedLots.order, t.id))).toMatchObject([
    { lot: t.lot.id, quantity: 2 },
  ]);
  await expect(cancelOrder(db, t.customer.id, t.id)).rejects.toThrow();
});
it('deduplicates carrier events, keeps shortages open, checks COD independently and blocks disputed completion', async () => {
  const s = await placed();
  const send = (action: string, key = action, amount?: number) =>
    dispatch(
      db,
      s.shop.id,
      s.id,
      action,
      key,
      new Date(),
      amount,
      action === 'short' ? { [s.sku.id]: 1 } : undefined,
    );
  await send('confirm');
  await send('ship');
  await Promise.all([send('short'), send('short')]);
  await expect(confirmReceived(db, s.customer.id, s.id)).rejects.toThrow();
  await send('deliver');
  expect((await s.current()).captured).toBe(0);
  await send('cod', 'money', 20000);
  await send('cod', 'money', 20000);
  expect((await s.current()).captured).toBe(20000);
  await orderTick(db, s.id, s.at(25));
  await openCase(db, s.customer.id, s.id, s.sku.id, 1, 'Thiếu nhãn', false);
  await orderTick(db, s.id, s.at(73));
  expect((await s.current()).status).toBe('delivered');
  expect((await timeline(db, s.id)).filter((x) => x.kind === 'short')).toHaveLength(1);
});
it('returns fresh parcels after one retry and regular after two', async () => {
  for (const fresh of [true, false]) {
    const s = await placed(fresh);
    const send = (a: string, key = a) => dispatch(db, s.shop.id, s.id, a, key);
    await send('confirm');
    await send('ship');
    await send('failed', '1');
    await send('failed', '2');
    if (!fresh) await send('failed', '3');
    await expect(send('deliver')).rejects.toThrow();
    await send('returned');
    expect((await s.current()).status).toBe('returned');
  }
});
it('auto completes once after 72 hours without a dispute', async () => {
  const s = await placed();
  for (const a of ['confirm', 'ship', 'deliver']) await dispatch(db, s.shop.id, s.id, a, a, s.at(1));
  await orderTick(db, s.id, s.at(72));
  expect((await s.current()).status).toBe('delivered');
  await Promise.all([1, 2].map(() => orderTick(db, s.id, s.at(73))));
  expect((await s.current()).status).toBe('completed');
  expect((await timeline(db, s.id)).filter((x) => x.kind === 'auto')).toHaveLength(1);
});
it.each(['cod', 'vietqr'] as const)('opens a single final shortage case and returns only 2 of 3 on %s', async method => {
  const paid = method === 'vietqr';
  const s = await placed(true, paid, 3);
  const sku = s.sku.id;
  const send = (action: string, key = action, amount?: number, actual?: Record<string, number>) =>
    dispatch(db, s.shop.id, s.id, action, key, s.at(1), amount, actual);
  for (const a of ['confirm', 'ship']) await send(a);
  expect(await db.select().from(shippedLots).where(eq(shippedLots.order, s.id))).toMatchObject([{ quantity: 3 }]);
  const actual = { [sku]: 2 };
  await expect(send('short', 'short', 20000, actual)).rejects.toThrow();
  await send('short', 'short', undefined, actual);
  expect((await timeline(db, s.id)).at(-1)?.actual).toEqual(actual);
  expect(await caseFeed(db, { owner: s.customer.id })).toEqual([]);
  expect(await s.current()).toMatchObject({ status: 'shipped', captured: paid ? 30000 : 0 });

  await Promise.all([send('failed'), send('failed')]);
  await expect(send('failed', 'another-key')).rejects.toThrow();
  const cases = await caseFeed(db, { owner: s.customer.id });
  expect(cases).toMatchObject([{ entry: { sku, quantity: 1, kind: 'short', status: 'support' } }]);
  expect((await timeline(db, s.id)).filter(e => e.kind === 'failed')).toHaveLength(1);
  expect(await s.current()).toMatchObject({ status: 'returning', deliveredAt: null });
  expect(await listRefunds(db, s.id)).toEqual([]);
  // Exercise the same limit both during parcel return and after it reaches the seller.
  if (paid) await send('returned');
  expect(await returnableQuantities(db, await s.current())).toEqual(new Map([[sku, 2]]));
  await expect(openCase(db, s.customer.id, s.id, sku, 3, 'Đổi trả ba', false)).rejects.toThrow(/vượt/);
  const returned = await openCase(db, s.customer.id, s.id, sku, 2, 'Đổi trả hai đơn vị đã nhận', false);
  expect(await returnableQuantities(db, await s.current())).toEqual(new Map());
  await expect(openCase(db, s.customer.id, s.id, sku, 1, 'Không còn hàng để đổi trả', false)).rejects.toThrow(/vượt/);
  if (!paid) await send('returned');
  await expect(send('cod', 'money', 30000)).rejects.toThrow();
  await expect(confirmReceived(db, s.customer.id, s.id)).rejects.toThrow();
  await orderTick(db, s.id, s.at(75));
  await completeDeliveredOrders(db, s.at(75));
  expect(await s.current()).toMatchObject({ status: 'returned', deliveredAt: null, completedAt: null });
  await expect(send('restock', 'in')).rejects.toThrow();
  await send('discard', 'out');
  expect((await checkoutLotBalances(db, sku))[0].quantity).toBe(2);
  expect((await orderFinance(db, s.shop.id))[0]).toMatchObject({ sold: 0, blocked: true });
  expect((await contributions(db, s.shop.id, s.at(-1), s.at(75))).every(row => row.shipped === 0)).toBe(true);

  await sellerCaseResponse(db, s.shop.id, returned.id, 'Đã tiếp nhận');
  for (const entry of [returned, cases[0].entry]) await resolveCase(db, entry.id, 'approve', 'Đã xác minh', 0);
  const refunds = await listRefunds(db, s.id);
  if (paid) {
    expect(refunds).toHaveLength(2);
    expect(refunds.find(r => r.case === returned.id)).toMatchObject({ goods: 20000 });
    expect(refunds.find(r => r.case === cases[0].entry.id)).toMatchObject({ goods: 10000 });
    expect(refunds.reduce((sum, r) => sum + r.goods + r.shipping, 0)).toBe((await s.current()).captured);
    for (const refund of refunds) await completeRefund(db, s.shop.id, refund.id);
    expect((await orderFinance(db, s.shop.id))[0]).toMatchObject({ sold: 0, blocked: false, readiness: 'Chưa hoàn thành' });
  } else expect(refunds).toEqual([]);

  const rollback = new Error('Do not persist global settlement periods from this test');
  await expect(db.transaction(async tx => {
    await tx.execute(sql`lock table ${settlementPeriods} in share row exclusive mode`);
    const [last] = await tx.select().from(settlementPeriods).orderBy(desc(settlementPeriods.cutoff)).limit(1);
    const payout = await closeSettlement(tx, new Date(Math.max(+s.at(75), last ? +new Date(last.cutoff) : 0) + 8 * 86400_000));
    expect(payout.find(row => row.shop === s.shop.id)).toBeUndefined();
    expect(await tx.select().from(settlementItems).where(eq(settlementItems.order, s.id))).toEqual([]);
    throw rollback;
  })).rejects.toBe(rollback);
});
it('serializes the buyer cancellation and warehouse handover', async () => {
  const s = await placed();
  await dispatch(db, s.shop.id, s.id, 'confirm', 'c');
  const result = await Promise.allSettled([
    cancelOrder(db, s.customer.id, s.id),
    dispatch(db, s.shop.id, s.id, 'ship', 's'),
  ]);
  expect(result.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
  const state = await s.current();
  const actual = await db.select().from(shippedLots).where(eq(shippedLots.order, s.id));
  expect(actual).toHaveLength(state.status === 'shipped' ? 1 : 0);
  expect(['shipped', 'cancelled']).toContain(state.status);
});
