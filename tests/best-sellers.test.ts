import { it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { db } from './fixture';
import { placed } from './placed';
import { bestSellers } from '../src/server/dashboard';
import { checkoutOrders, orderCases, refunds } from '../src/server/schema';

it('ranks completed sales after completed returns without double-counting refunds', async () => {
  const a = await placed(false, true, 2);
  const b = await placed(false, true, 2);
  for (const [fixture, quantity] of [[a, 10], [b, 9]] as const) {
    const [order] = await db.select().from(checkoutOrders).where(eq(checkoutOrders.id, fixture.id));
    await db.update(checkoutOrders).set({ status: 'completed', snapshot: { ...order.snapshot, lines: order.snapshot.lines.map(line => ({ ...line, quantity })) } }).where(eq(checkoutOrders.id, fixture.id));
  }
  const [entry] = await db.insert(orderCases).values({ order: a.id, sku: a.sku.id, quantity: 2, kind: 'return', status: 'approved', reason: 'Trả hàng' }).returning();
  await db.insert(refunds).values({ order: a.id, case: entry.id, key: 'return', method: 'vietqr', goods: 2 * a.sku.price, shipping: 0, status: 'completed', reason: 'Trả hàng' });
  const rows = await bestSellers(db);
  expect(rows.find(x => x.id === a.product.id)?.sold).toBe(8);
  expect(rows.findIndex(x => x.id === b.product.id)).toBeLessThan(rows.findIndex(x => x.id === a.product.id));
  await db.insert(refunds).values({ order: a.id, case: entry.id, key: 'duplicate-case', method: 'vietqr', goods: 0, shipping: 0, status: 'completed', reason: 'Đối chiếu' });
  expect((await bestSellers(db)).find(x => x.id === a.product.id)?.sold).toBe(8);
  const [rest] = await db.insert(orderCases).values({ order: a.id, sku: a.sku.id, quantity: 8, kind: 'return', status: 'approved', reason: 'Trả phần còn lại' }).returning();
  await db.insert(refunds).values({ order: a.id, case: rest.id, key: 'rest', method: 'vietqr', goods: 8 * a.sku.price, shipping: 0, status: 'completed', reason: 'Trả hết' });
  expect((await bestSellers(db)).some(x => x.id === a.product.id)).toBe(false);
});

it('includes only current 3, 4 and 5 star certificates in the general OCOP filter', async () => {
  const { item } = await import('./catalog-fixture');
  const { productCertificates } = await import('../src/server/schema');
  const { searchCatalog, parseSearchFilters } = await import('../src/server/catalog-search');
  const fixtures = await Promise.all([item(), item(), item(), item()]);
  for (const [index, fixture] of fixtures.entries()) await db.insert(productCertificates).values({ product: fixture.product.id, certificate: crypto.randomUUID(), stars: index === 3 ? 3 : index + 3, startsAt: new Date(Date.now() - 86400000 * 2), expiresAt: new Date(Date.now() + (index === 3 ? -1 : 2) * 86400000) });
  const filter = parseSearchFilters(new URLSearchParams('stars=all'));
  for (const [index, fixture] of fixtures.entries()) {
    const result = await searchCatalog(db, 'product', fixture.product.published!.name, 1, filter);
    expect(result.items.some(row => row.id === fixture.product.id)).toBe(index !== 3);
  }
});
