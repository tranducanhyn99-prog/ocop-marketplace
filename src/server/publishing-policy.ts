import { eq, and, ne, inArray } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import { sanctions as cases, moderationRules as rules } from './schema';
export async function restricted(db: DB, draft: { category: string }) {
  const text = Object.values(draft).join(' ').toLowerCase();
  return (await db.select().from(rules).where(eq(rules.active, true))).filter((r) =>
    r.kind === 'category'
      ? draft.category.toLowerCase() === r.value.toLowerCase()
      : text.includes(r.value.toLowerCase()),
  );
}
export async function checkPublishing(db: DB, shop: string) {
  const [block] = await db
    .select()
    .from(cases)
    .where(
      and(
        eq(cases.shop, shop),
        ne(cases.state, 'lifted'),
        inArray(cases.measure, ['restrict', 'suspend', 'lock']),
      ),
    );
  requireThat(!block, 'Gian hàng đang bị hạn chế đăng sản phẩm.');
}
