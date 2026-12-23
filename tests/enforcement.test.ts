import { restricted } from '../src/server/publishing-policy';
import { decide } from '../src/server/revisions';
import { sanctions, products } from '../src/server/schema';
import { it, expect } from 'vitest';
import { db, buyer, email } from './fixture';
import { placed } from './placed';
import { publicProduct } from '../src/server/public-product';
import { enforce, appeal, resolve, inspect, policy } from '../src/server/enforcement';
import { inventoryLots } from '../src/server/schema';
import { eq } from 'drizzle-orm';
it('restricts sanctions, blocks new sales, keeps active orders for review, scopes evidence and appeals', async () => {
  const s = await placed();
  const moderator = { role: 'Moderator', scope: { kind: 'platform' } } as const;
  const admin = { role: 'Admin', scope: { kind: 'platform' } } as const;
  const mod = { active: moderator, user: await buyer(email()) };
  const boss = { active: admin, user: await buyer(email()) };
  const seller = { active: { role: 'Seller', scope: { kind: 'shop', id: s.shop.id } } as const, user: s.owner };
  const input = {
    product: s.product.id,
    severity: 'serious',
    measure: 'lock',
    reason: 'Nguồn gốc không khớp',
    evidence: 'Đối chiếu nhãn',
  };
  await expect(enforce(db, mod, input)).rejects.toThrow();
  await expect(enforce(db, boss, { ...input, reason: '' })).rejects.toThrow();
  const c = await enforce(db, boss, input);
  expect(await publicProduct(db, s.product.id)).toBeFalsy();
  expect((await s.current()).status).toBe('held_cod');
  await expect(inspect(db, mod, c.id, s.id, 'Kiểm tra')).rejects.toThrow();
  await inspect(db, boss, c.id, s.id, 'Tiếp tục theo dõi');
  await expect(
    appeal(
      db,
      { ...seller, active: { ...seller.active, scope: { kind: 'shop', id: crypto.randomUUID() } } },
      c.id,
      'Đính chính',
    ),
  ).rejects.toThrow();
  await appeal(db, seller, c.id, 'Đính chính');
  await expect(resolve(db, mod, c.id, true, 'Sai sót')).rejects.toThrow();
  await resolve(db, boss, c.id, true, 'Đã xác minh');
  expect(await publicProduct(db, s.product.id)).toBeTruthy();
  await expect(policy(db, mod, 'keyword', 'abc')).rejects.toThrow();
  await policy(db, boss, 'keyword', s.product.draft.name);
  expect(await restricted(db, s.product.draft)).toHaveLength(1);
  await enforce(db, boss, { ...input, measure: 'safety', lot: s.lot.id });
  expect((await db.select().from(inventoryLots).where(eq(inventoryLots.id, s.lot.id)))[0].isolated).toBe(true);
});
it('allows the shop to appeal a rejected draft and routes an overturned decision through the publication checks', async () => {
  const s = await placed();
  const mod = await buyer(email(), 'Moderator');
  const admin = {
    active: { role: 'Admin', scope: { kind: 'platform' } } as const,
    user: await buyer(email(), 'Admin'),
  };
  const seller = { active: { role: 'Seller', scope: { kind: 'shop', id: s.shop.id } } as const, user: s.owner };
  await decide(
    db,
    { role: 'Moderator', scope: { kind: 'platform' } },
    mod.id,
    s.product.id,
    'reject',
    'Cần kiểm tra',
  );
  const [c] = await db.select().from(sanctions).where(eq(sanctions.product, s.product.id));
  expect(c?.measure).toBe('reject');
  await appeal(db, seller, c.id, 'Đã cung cấp đủ');
  await resolve(db, admin, c.id, true, 'Hồ sơ hợp lệ');
  const [p] = await db.select().from(products).where(eq(products.id, s.product.id));
  expect(p.reviewState).toBe('approved');
});
