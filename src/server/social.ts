import { and, eq, isNull, desc, inArray } from 'drizzle-orm';
import { z } from 'zod';
import type { Grant } from './authorization';
import { requireThat, type DB } from './account';
import { bookmarks as marks, productQuestions as posts, products, shops, applications } from './schema';
import { publicProductPredicate } from './catalog-search';
import { publicProduct } from './public-product';
import { publicShop } from './cooperative';
import { shopId } from './revisions';

export async function interact(db: DB, g: Grant, user: string, input: Record<string, string>) {
  const { action, id } = input;
  requireThat(z.uuid().safeParse(id).success);
  if (action === 'ask' || action === 'reply')
    requireThat(input.body?.trim() && input.body.length <= 500, 'Nhập nội dung từ 1–500 ký tự.');
  if (action === 'reply') {
    const shop = shopId(g);
    const [answered] = await db
      .update(posts)
      .set({ answer: input.body.trim(), answeredAt: new Date(), responder: user })
      .where(
        and(
          eq(posts.id, id),
          isNull(posts.answer),
          inArray(posts.product, db.select({ id: products.id }).from(products).where(eq(products.shop, shop))),
        ),
      )
      .returning();
    requireThat(answered, 'Câu hỏi đã được trả lời hoặc không thuộc gian hàng.');
    return;
  }
  requireThat(
    g.role === 'Customer' && g.scope.kind === 'self' && g.scope.id === user,
    'Vui lòng chọn vai trò người mua.',
  );
  const kind = ['follow', 'unfollow'].includes(action) ? 'shop' : 'product';
  if (action === 'unfollow' || action === 'unsave') {
    await db.delete(marks).where(and(eq(marks.owner, user), eq(marks.target, id), eq(marks.kind, kind)));
    return;
  }
  requireThat(['ask', 'save', 'follow'].includes(action));
  requireThat(
    kind === 'shop' ? await publicShop(db, id) : await publicProduct(db, id),
    'Nội dung không còn công khai.',
  );
  if (action === 'ask') {
    await db.insert(posts).values({ product: id, owner: user, body: input.body.trim() });
    return;
  }
  await db.insert(marks).values({ owner: user, kind, target: id }).onConflictDoNothing();
}
export const questions = (db: DB, id: string) =>
  db
    .select({
      id: posts.id,
      body: posts.body,
      answer: posts.answer,
      askedAt: posts.askedAt,
      answeredAt: posts.answeredAt,
    })
    .from(posts)
    .where(eq(posts.product, id))
    .orderBy(desc(posts.askedAt));
export async function saved(db: DB, user: string) {
  const own = eq(marks.owner, user);
  const items = await db
    .select({ id: marks.target, content: products.published })
    .from(marks)
    .innerJoin(products, eq(products.id, marks.target))
    .innerJoin(shops, eq(shops.id, products.shop))
    .innerJoin(applications, eq(applications.id, shops.application))
    .where(and(own, eq(marks.kind, 'product'), publicProductPredicate()));
  const follows = await db
    .select({ id: marks.target, profile: applications.profile })
    .from(marks)
    .innerJoin(shops, eq(shops.id, marks.target))
    .innerJoin(applications, eq(applications.id, shops.application))
    .where(and(own, eq(marks.kind, 'shop'), eq(applications.state, 'approved')));
  return {
    products: items.map((x) => ({ id: x.id, name: x.content!.name })),
    shops: follows.map((x) => ({ id: x.id, name: x.profile.name })),
  };
}
export function storefront(db: DB, id: string) {
  return db
    .select({ id: products.id, content: products.published })
    .from(products)
    .innerJoin(shops, eq(shops.id, products.shop))
    .innerJoin(applications, eq(applications.id, shops.application))
    .where(and(eq(products.shop, id), publicProductPredicate()));
}
