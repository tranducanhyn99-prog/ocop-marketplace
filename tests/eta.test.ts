import { it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from './fixture';
import { placed } from './placed';
import { checkoutPreview } from '../src/server/checkout';
import { quoteDelivery } from '../src/server/delivery';
import { customerAddresses, deliveryRoutes, inventoryLots } from '../src/server/schema';
import { changeOrderAddress } from '../src/server/after-sales';
import { confirmBy, dispatch, shipBy, timeline } from '../src/server/dispatch';
import { searchCatalog } from '../src/server/catalog-search';
it('quotes each shop separately and keeps preparation independent from confirmation and transit', async () => {
  const fresh = await placed(),
    regular = await placed(false);
  const [address] = await db
    .select()
    .from(customerAddresses)
    .where(eq(customerAddresses.owner, fresh.customer.id));
  const plan = await checkoutPreview(db, fresh.customer.id, {
    province: '46',
    address: address.id,
    service: 'standard',
    lines: [fresh, regular].map((s) => ({ sku: s.sku.id, quantity: 1 })),
  });
  for (const [s, prep] of [
    [fresh, 12],
    [regular, 48],
  ] as const) {
    expect(plan.groups.find((g) => g.shop === s.shop.id)).toMatchObject({
      hours: 4,
      preparationHours: prep,
      etaHours: prep + 4,
      fee: 0,
    });
    const quote = await quoteDelivery(db, s.shop.id, s.sku.id, '46', 'standard', 1, [s.lot], s.start);
    expect(quote).toMatchObject({ eta: s.at(prep + 4), fee: 0 });
    expect(await confirmBy(db, await s.current())).toEqual(s.at(s === fresh ? 6 : 24));
    await dispatch(db, s.shop.id, s.id, 'confirm', 'c');
    const o = await s.current();
    expect(o.snapshot).toMatchObject({
      eta: s.at(prep + 4).toISOString(),
      preparationHours: prep,
      deliveryHours: 4,
    });
    expect(shipBy(o)).toEqual(s.at(prep));
    await dispatch(db, s.shop.id, s.id, 'ship', 's', s.at(2));
    expect((await timeline(db, s.id)).at(-1)?.message).toContain('đúng hạn');
    const { preparationHours, ...legacy } = o.snapshot;
    expect(preparationHours).toBe(prep);
    expect(shipBy({ ...o, snapshot: { ...legacy, eta: s.at(4).toISOString() } })).toEqual(s.start);
  }
});
it('switching destination only changes transit and does not restart preparation', async () => {
  const s = await placed();
  const [addr] = await db
    .insert(customerAddresses)
    .values({ owner: s.customer.id, province: '48', category: 'Nhà riêng', address: 'Mẫu khác' })
    .returning();
  await db
    .insert(deliveryRoutes)
    .values({ shop: s.shop.id, province: '48', service: 'standard', hours: 6, baseFee: 0, feePerKg: 0 });
  for (let i = 0; i < 2; i++) await changeOrderAddress(db, s.customer.id, s.id, addr.id, '48');
  expect((await s.current()).snapshot.eta).toBe(s.at(18).toISOString());
});
it('excludes stock expiring during preparation from search, detail and checkout', async () => {
  const s = await placed();
  await db
    .update(inventoryLots)
    .set({ expiresAt: s.at(10) })
    .where(eq(inventoryLots.id, s.lot.id));
  const [addr] = await db.select().from(customerAddresses).where(eq(customerAddresses.owner, s.customer.id));
  expect(
    (await searchCatalog(db, 'product', s.product.draft.name, 1, { destination: '46' })).items,
  ).toHaveLength(0);
  expect(
    await quoteDelivery(db, s.shop.id, s.sku.id, '46', 'standard', 1, [{ ...s.lot, expiresAt: s.at(10) }]),
  ).toMatchObject({ proposal: { missing: 1 } });
  expect(
    (
      await checkoutPreview(db, s.customer.id, {
        province: '46',
        address: addr.id,
        service: 'standard',
        lines: [{ sku: s.sku.id, quantity: 1 }],
      })
    ).groups,
  ).toHaveLength(0);
});
