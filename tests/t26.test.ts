import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { saveDeliveryRoute, quoteDelivery } from '../src/server/delivery';
it('rejects 36h strawberries and cold chain, charges avocado by weight and class', async () => {
  for (const [hours, cold] of [
    [24, false],
    [48, true],
    [48, false],
  ] as const) {
    const s = await item({
      maxDeliveryHours: hours,
      transport: cold ? 'cold' : 'ambient',
      shippingClass: 'fresh',
    });
    await saveDeliveryRoute(db, s.seller, {
      province: '46',
      service: 'standard',
      hours: '36',
      baseFee: '5000',
      feePerKg: '1000',
      freshFee: '3000',
      pickup: 'Huế',
    });
    const quote = await quoteDelivery(db, s.shop.id, s.sku.id, '46', 'standard', 3, [s.lot]);
    if (cold || hours === 24) expect(quote.ok).toBe(false);
    else expect(quote).toMatchObject({ ok: true, fee: 10000 });
  }
});
