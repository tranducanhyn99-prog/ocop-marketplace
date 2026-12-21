import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { searchCatalog } from '../src/server/catalog-search';
import { deliveryRoutes, productSkus } from '../src/server/schema';
import { eq } from 'drizzle-orm';
it('sorts matching items by price before pagination and recalculates delivery by destination', async () => {
  const name = crypto.randomUUID(),
    a = await item({ name }),
    b = await item({ name });
  await db.update(productSkus).set({ price: 8000 }).where(eq(productSkus.id, b.sku.id));
  await db
    .insert(deliveryRoutes)
    .values({ shop: a.shop.id, province: '46', service: 'standard', hours: 4, feePerKg: 0, baseFee: 0 });
  const search = async (destination?: string) =>
    (
      await searchCatalog(db, 'product', name, 1, {
        sort: 'priceAsc',
        destination,
        minPrice: 5000,
        inStock: true,
      })
    ).items.map((x) => x.id);
  expect(await search()).toEqual([b.product.id, a.product.id]);
  expect(await search('46')).toEqual([a.product.id]);
  expect(await search('48')).toEqual([]);
  expect((await searchCatalog(db,'product',name,1,{rating:3})).items).toHaveLength(0);
  for(const sort of ['relevance','newest','sold','rating','priceDesc'] as const){
    const result=await searchCatalog(db,'product',name,1,{sort});
    expect(result.items).toHaveLength(2);
    if(sort==='priceDesc')expect(result.items[0].id).toBe(a.product.id);
  }
});
