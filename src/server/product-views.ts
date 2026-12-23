import { z } from 'zod';
import type { DB } from './account';
import { publicProduct } from './public-product';
import { productViews } from './schema';

export async function recordProductView(db:DB, product:string, id:string) {
  if (!z.uuid().safeParse(id).success) return;
  const visible = await publicProduct(db, product);
  if (visible) {
    await db.insert(productViews).values({id, product, shop:visible.shop}).onConflictDoNothing();
  }
}
