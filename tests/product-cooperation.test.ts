import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { publicProduct, publicShopProducts } from '../src/server/public-product';
import type { Grant } from '../src/server/authorization';
import { changeProductCooperation, cooperationOverview, hasActiveProductCooperation } from '../src/server/product-cooperation';
import { applications, cooperativeRecords, productionSites, productCooperations, products, shops, users } from '../src/server/schema';
import { buyer, db, email } from './fixture';

it('does not use a legacy cross-province membership for product cooperation', async () => {
  const [producer] = await db.insert(users).values({ email: email(), verified: true, producer: true }).returning();
  const { id: owner } = await buyer(email());
  const [app] = await db.insert(applications).values({ owner, state: 'approved', files: {}, profile: { kind: 'HTX', province: '46' } }).returning();
  const [shop] = await db.insert(shops).values({ owner, application: app.id, registration: crypto.randomUUID() }).returning();
  const producerGrant: Grant = { role: 'Producer', scope: { kind: 'self', id: producer.id } };
  const managerGrant: Grant = { role: 'CooperativeManager', scope: { kind: 'cooperative', id: shop.id } };
  await db.insert(cooperativeRecords).values({ producer: producer.id, cooperative: shop.id, kind: 'membership', status: 'active', sender: 'producer' });
  const [product] = await db.insert(products).values({ shop: shop.id, producer: producer.id, confirmed: true, draft: {
    name: 'Cà phê mẫu', category: 'Đồ uống', tags: '', origin: 'Huế', storage: 'Khô', ingredients: 'Cà phê', process: 'Rang', season: 'Đang vào mùa', photo: '',
  } }).returning();
  await db.insert(productionSites).values({ producer: producer.id, province: '48', address: 'Vườn mẫu ở Đà Nẵng' });
  const changeProvince = (province: string) => db.update(productionSites).set({ province }).where(eq(productionSites.producer, producer.id));
  const propose = { action: 'propose', product: product.id, cooperative: shop.id, evidence: 'Hồ sơ lô mẫu' };
  const active = () => hasActiveProductCooperation(db, product.id, producer.id, shop.id);

  for (const grant of [producerGrant, managerGrant]) {
    expect((await cooperationOverview(db, grant)).eligible).toEqual([]);
    await expect(changeProductCooperation(db, grant, propose)).rejects.toThrow('cùng tỉnh/thành');
  }
  expect((await cooperationOverview(db, producerGrant)).history).toEqual([]);

  await changeProvince('46');
  expect((await cooperationOverview(db, managerGrant)).eligible).toMatchObject([{ product: product.id }]);
  await changeProductCooperation(db, managerGrant, propose);
  const [pending] = await db.select().from(productCooperations).where(eq(productCooperations.product, product.id));
  const accept = { action: 'accept', id: pending.id };
  await changeProvince('48');
  await expect(changeProductCooperation(db, producerGrant, accept)).rejects.toThrow('cùng tỉnh/thành');
  expect((await cooperationOverview(db, producerGrant)).history[0].link.status).toBe('pending');

  await changeProvince('46');
  await changeProductCooperation(db, producerGrant, accept);
  expect(await active()).toBe(true);
  await db.update(products).set({published:product.draft}).where(eq(products.id,product.id));
  expect(await publicProduct(db,product.id)).toBeDefined();
  expect(await publicShopProducts(db, shop.id)).toMatchObject([{ id: product.id, skus: [], ocop: null }]);
  await changeProvince('48');
  expect(await active()).toBe(false);
  expect(await publicProduct(db,product.id)).toBeUndefined();
  expect(await publicShopProducts(db, shop.id)).toEqual([]);

  // Invalid legacy membership must not prevent the parties from ending the product link.
  const plans = { id: pending.id, stockPlan: 'Trả hàng tồn', orderPlan: 'Tiếp tục xử lý đơn cũ' };
  await changeProductCooperation(db, producerGrant, { action: 'withdraw', ...plans });
  await changeProductCooperation(db, managerGrant, { action: 'close', ...plans });
  expect((await cooperationOverview(db, producerGrant)).history[0].link.status).toBe('ended');
});
