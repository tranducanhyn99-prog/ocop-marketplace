import { eq, and, inArray } from 'drizzle-orm';
import { compare } from 'bcryptjs';
import { type DB, address, issue, consume, encode, requireThat } from './account';
import { users, keys } from './schema';
export const revoke = (db: DB, id: string) =>
  db.delete(keys).where(and(eq(keys.userId, id), inArray(keys.kind, ['session', 'reset'])));
export async function requestReset(db: DB, e: string) {
  const [u] = await db
    .select()
    .from(users)
    .where(eq(users.email, address(e)));
  if (u?.verified && u.password) return issue(db, u.id, 'reset', 15);
}
async function replace(db: DB, id: string, p: string) {
  await db
    .update(users)
    .set({ password: await encode(p) })
    .where(eq(users.id, id));
  await revoke(db, id);
}
export const reset = (db: DB, t: string, p: string) =>
  db.transaction(async (tx) => replace(tx, await consume(tx, t, 'reset'), p));
export const change = (db: DB, id: string, old: string, p: string) =>
  db.transaction(async (tx) => {
    const [u] = await tx.select().from(users).where(eq(users.id, id)).for('update');
    requireThat(
      Buffer.byteLength(old) <= 72 && u?.password && (await compare(old, u.password)),
      'Mật khẩu cũ không đúng.',
    );
    await replace(tx, id, p);
  });
