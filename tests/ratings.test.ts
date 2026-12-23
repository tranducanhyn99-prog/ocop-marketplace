import { it, expect } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { dispatch } from '../src/server/dispatch';
import { rate, respond, feedback } from '../src/server/ratings';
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
