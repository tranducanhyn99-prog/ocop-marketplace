import { it, expect } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { orderTick, dispatch, timeline } from '../src/server/dispatch';
import { cancelOrder, confirmReceived, createTracking, listRefunds, openCase } from '../src/server/after-sales';
import { checkoutLotBalances } from '../src/server/checkout';
import { eq } from 'drizzle-orm';
import { shippedLots } from '../src/server/schema';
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
it('records 2 of 3 without COD and never restocks missing or rejected goods', async () => {
  const s = await placed(true, false, 3);
  for (const a of ['confirm', 'ship']) await dispatch(db, s.shop.id, s.id, a, a);
  const actual = { [s.sku.id]: 2 };
  await expect(dispatch(db, s.shop.id, s.id, 'short', 'short', new Date(), 20000, actual)).rejects.toThrow();
  await dispatch(db, s.shop.id, s.id, 'short', 'short', new Date(), undefined, actual);
  expect((await timeline(db, s.id)).at(-1)?.actual).toEqual(actual);
  expect((await s.current()).captured).toBe(0);
  for (const a of ['failed', 'returned']) await dispatch(db, s.shop.id, s.id, a, a);
  await expect(dispatch(db, s.shop.id, s.id, 'restock', 'in')).rejects.toThrow();
  await dispatch(db, s.shop.id, s.id, 'discard', 'out');
  expect((await checkoutLotBalances(db, s.sku.id))[0].quantity).toBe(2);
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
