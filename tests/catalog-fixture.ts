import { buyer, db, email } from './fixture';
import { applications, users, products, productSkus, shops, inventoryLots } from '../src/server/schema';
import { eq } from 'drizzle-orm';
import type { ProductContent } from '../src/server/catalog-draft';
export async function item(extra: Partial<ProductContent> = {}) {
  const owner = await buyer(email());
  await db.update(users).set({ producer: true }).where(eq(users.id, owner.id));
  const [app] = await db
    .insert(applications)
    .values({
      owner: owner.id,
      state: 'approved',
      profile: { name: 'HTX Mẫu', province: '46', kind: 'HTX' },
      files: {},
    })
    .returning();
  const [shop] = await db
    .insert(shops)
    .values({ owner: owner.id, registration: crypto.randomUUID(), application: app.id })
    .returning();
  const draft: ProductContent = {
    name: crypto.randomUUID(),
    category: 'Nông sản',
    origin: 'Huế',
    storage: 'Khô',
    tags: '',
    ingredients: 'Mẫu',
    process: 'Sấy',
    season: 'Đang vào mùa',
    photo: '',
    ...extra,
  };
  const [product] = await db
    .insert(products)
    .values({ shop: shop.id, producer: owner.id, draft, published: draft, confirmed: true })
    .returning();
  const [sku] = await db
    .insert(productSkus)
    .values({ shop: shop.id, product: product.id, code: 'SKU', package: 'Hộp', grams: 500, price: 10000 })
    .returning();
  const [lot] = await db
    .insert(inventoryLots)
    .values({ sku: sku.id, quantity: 5, code: 'LO', producer: owner.id })
    .returning();
  return {
    owner,
    shop,
    product,
    sku,
    lot,
    seller: { role: 'Seller', scope: { kind: 'shop', id: shop.id } },
    manager: { role: 'CooperativeManager', scope: { kind: 'cooperative', id: shop.id } },
    mod: { role: 'Moderator', scope: { kind: 'platform' } },
    producer: { role: 'Producer', scope: { kind: 'self', id: owner.id } },
    customer: { role: 'Customer', scope: { kind: 'self', id: owner.id } },
  } as const;
}
