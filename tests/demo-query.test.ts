import { expect, it } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { checkoutLotBalances } from '../src/server/checkout';
import { dispatch } from '../src/server/dispatch';
import { deliveredFinance } from '../src/server/finance';

it('keeps reservations separate for each item in the same cart lookup', async () => {
  const a = await placed(true, false, 1);
  const b = await placed(false, false, 2);
  const rows = await checkoutLotBalances(db, [a.sku.id, b.sku.id]);
  for (const sku of [a.sku.id, b.sku.id]) {
    expect(rows.filter(row => row.sku === sku)).toEqual(await checkoutLotBalances(db, sku));
  }
  expect(rows.reduce((total, row) => total + row.reserved, 0)).toBe(3);
});

it('filters revenue by shop and inclusive start, exclusive end of delivery period', async () => {
  const s = await placed();
  for (const action of ['confirm', 'ship', 'deliver']) await dispatch(db, s.shop.id, s.id, action, action);
  const [row] = await deliveredFinance(db, s.shop.id, s.at(-1), s.at(1));
  const at = row.order.deliveredAt!;
  expect(row.order.id).toBe(s.id);
  expect(await deliveredFinance(db, s.shop.id, at, s.at(1))).toHaveLength(1);
  expect(await deliveredFinance(db, s.shop.id, s.at(-1), at)).toEqual([]);
  expect(await deliveredFinance(db, crypto.randomUUID(), at, s.at(1))).toEqual([]);
});
