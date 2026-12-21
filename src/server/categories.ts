import { asc, eq, sql } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import type { Grant } from './authorization';
import { taxonomy as tree, products } from './schema';
type Node = typeof tree.$inferSelect;
function lineage(row: Node, rows: Node[]) {
  const result = [row];
  while (row.parent) {
    const next = rows.find((x) => x.id === row.parent);
    requireThat(
      next && !result.includes(next) && result.length < 3,
      'Danh mục tối đa ba cấp và không được tạo vòng lặp.',
    );
    result.unshift(next);
    row = next;
  }
  return result;
}
export async function categories(db: DB, all = false) {
  const rows = await db.select().from(tree).orderBy(asc(tree.rank), asc(tree.name));
  return rows.flatMap((row) => {
    const path = lineage(row, rows);
    return all || path.every((x) => x.state === 'active')
      ? [{ ...row, label: path.map((x) => x.name).join(' › ') }]
      : [];
  });
}
export async function requireCategory(db: DB, name: string) {
  await db.execute(sql`lock table catalog_category in share mode`);
  requireThat(
    (await categories(db)).some((x) => x.name === name),
    'Danh mục không còn khả dụng.',
  );
}
export async function editCategory(db: DB, grant: Grant, actor: string, input: Record<string, string>) {
  const suggest = input.action === 'suggest';
  requireThat(
    suggest
      ? ['Seller', 'CooperativeManager'].includes(grant.role)
      : grant.role === 'Admin' && ['save', 'add', 'decline'].includes(input.action),
  );
  await db.transaction(async (tx) => {
    await tx.execute(sql`lock table catalog_category in share row exclusive mode`);
    const rows = await tx.select().from(tree);
    const current = rows.find((x) => x.id === input.id);
    if (input.action === 'decline') {
      requireThat(current?.state === 'pending');
      await tx.delete(tree).where(eq(tree.id, current.id));
      return;
    }
    const name = input.name?.trim(),
      rank = Number(input.rank || 0);
    requireThat(
      name && name.length <= 100 && Number.isInteger(rank) && rank >= 0 && rank <= 9999,
      'Tên hoặc thứ tự không hợp lệ.',
    );
    const update = input.action === 'save';
    requireThat(!update || current);
    const id = update ? current!.id : crypto.randomUUID();
    requireThat(
      !rows.some((x) => x.id !== id && x.name.toLowerCase() === name.toLowerCase()),
      'Tên danh mục đã tồn tại.',
    );
    const row = {
      id,
      name,
      parent: input.parent || null,
      rank,
      state: suggest ? 'pending' : input.hidden ? 'hidden' : 'active',
      author: current?.author ?? actor,
    };
    const next = [...rows.filter((x) => x.id !== id), row];
    for (const x of next) lineage(x, next);
    requireThat(
      lineage(row, next)
        .slice(0, -1)
        .every((x) => x.state !== 'pending' && (!suggest || x.state === 'active')),
      'Không thể chọn danh mục cha.',
    );
    if (!update) {
      await tx.insert(tree).values(row);
      return;
    }
    await tx.update(tree).set(row).where(eq(tree.id, id));
    if (current!.state !== 'pending' && name !== current!.name) {
      for (const key of ['draft', 'published'] as const) {
        const field = products[key];
        await tx
          .update(products)
          .set({ [key]: sql`jsonb_set(${field},'{category}',to_jsonb(${name}::text))` })
          .where(sql`${field}->>'category'=${current!.name}`);
      }
    }
  });
}
