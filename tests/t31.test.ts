import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { offer } from '../src/server/offers';
import { deliveryRoutes } from '../src/server/schema';
it('quotes the selected variant, rejects unknown destinations and excessive quantity', async () => {
  const { shop, sku } = await item();
  await db
    .insert(deliveryRoutes)
    .values({ shop: shop.id, province: '46', hours: 4, service: 'standard', feePerKg: 1000, baseFee: 5000 });
  expect((await offer(db, sku, '46', 'standard', 3)).fee).toBe(7000);
  expect((await offer(db, sku, '46', 'standard', 6)).available).toBe(5);
  expect((await offer(db, sku, '48', 'standard', 1)).error).toBeTruthy();
});
