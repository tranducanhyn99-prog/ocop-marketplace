import { it, expect } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { dispatch } from '../src/server/dispatch';
import { rate, respond, feedback, ratingSummaries } from '../src/server/ratings';
import { searchCatalog } from '../src/server/catalog-search';
it('only rates actual purchases once, permits one edit, scopes replies and excludes hidden feedback', async () => {
  const s = await placed();
  const submit = (edit = false, user = s.customer.id, now = new Date()) =>
    rate(db, user, s.id, s.sku.id, edit ? 5 : 3, 'Cà phê thơm', [], edit, now);
  await expect(submit()).rejects.toThrow();
  for (const a of ['confirm', 'ship', 'deliver']) await dispatch(db, s.shop.id, s.id, a, a);
  await expect(submit(false, s.owner.id)).rejects.toThrow();
  await submit();
  await expect(submit()).rejects.toThrow();
  await expect(submit(true, s.customer.id, s.at(170))).rejects.toThrow();
  await submit(true);
  await expect(submit(true)).rejects.toThrow();
  const [r] = await feedback(db, s.product.id);
  expect(r.stars).toBe(5);
  const other = crypto.randomUUID();
  expect(await ratingSummaries(db, [s.product.id, other])).toEqual(new Map([[s.product.id, '5.0/5 · 1 đánh giá']]));
  expect(await ratingSummaries(db, [])).toEqual(new Map());
  const search = async () => (await searchCatalog(db, 'product', s.product.draft.name, 1, { rating: 4 })).items;
  expect(await search()).toHaveLength(1);
  const seller = { role: 'Seller', scope: { kind: 'shop', id: s.shop.id } } as const;
  await expect(
    respond(db, { ...seller, scope: { kind: 'shop', id: crypto.randomUUID() } }, r.id, 'reply', 'OK'),
  ).rejects.toThrow();
  await respond(db, seller, r.id, 'reply', 'Cảm ơn');
  await respond(db, seller, r.id, 'report', 'Sai thông tin');
  await expect(respond(db, seller, r.id, 'hide', 'Ẩn')).rejects.toThrow();
  await respond(db, { role: 'Moderator', scope: { kind: 'platform' } }, r.id, 'hide', 'Nội dung vi phạm');
  expect(await feedback(db, s.product.id)).toHaveLength(0);
  expect(await ratingSummaries(db, [s.product.id])).toEqual(new Map());
  expect(await search()).toHaveLength(0);
});
it('withholds unapproved photos and rejects a sixth attachment', async () => {
  const s = await placed();
  for (const a of ['confirm', 'ship', 'deliver']) await dispatch(db, s.shop.id, s.id, a, a);
  const photo = new File(
    [
      Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW9sAAAAASUVORK5CYII=',
        'base64',
      ),
    ],
    'test.png',
  );
  const images = (n: number) =>
    rate(db, s.customer.id, s.id, s.sku.id, 4, 'Hàng mẫu', Array(n).fill(photo), false);
  await expect(images(6)).rejects.toThrow();
  await images(5);
  const [row] = await feedback(db, s.product.id);
  expect(row.photos).toBe(0);
  const grant = { role: 'Moderator', scope: { kind: 'platform' } } as const;
  await expect(respond(db, grant, row.id, 'publish', 'Ảnh hợp lệ', 'stale')).rejects.toThrow();
  await respond(db, grant, row.id, 'publish', 'Ảnh hợp lệ', row.version.toISOString());
  expect((await feedback(db, s.product.id))[0].photos).toBe(5);
});

it('counts only orders received for confirmation in one shop’s cancellation rate',async()=>{
  const {reputation}=await import('../src/server/ratings');
  const {orderTick}=await import('../src/server/dispatch');
  const {cancelOrder}=await import('../src/server/after-sales');
  const {checkoutOrders}=await import('../src/server/schema');
  const s=await placed();
  const original=await s.current();
  const [confirmed,withdrawn]=await db.insert(checkoutOrders).values(
    ['allocated','held_cod','expired','held_online'].map(status=>({
      batch:original.batch,shop:s.shop.id,status,total:original.total,snapshot:{
        ...original.snapshot,method:status==='held_cod'||status==='allocated'?'cod' as const:'vietqr' as const
      },sellerConfirmedAt:status==='allocated'?new Date():null
    }))
  ).returning();
  await cancelOrder(db,s.customer.id,withdrawn.id);
  await orderTick(db,s.id,s.at(6));
  await orderTick(db,s.id,s.at(7));
  expect(confirmed.sellerConfirmedAt).toBeTruthy();
  expect(await reputation(db,s.shop.id)).toContain('Hủy do quá hạn xác nhận · 50% (1/2)');
  const other=await placed();
  await cancelOrder(db,other.customer.id,other.id);
  expect(await reputation(db,other.shop.id)).toContain('Hủy do quá hạn xác nhận · Chưa đủ dữ liệu');
});
