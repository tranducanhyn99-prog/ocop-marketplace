import { createHash, randomBytes } from 'node:crypto';
import { hash, compare } from 'bcryptjs';
import { eq, and, gt } from 'drizzle-orm';
import { z } from 'zod';
import { users, keys, activity } from './schema';
import { connectDb } from './db';
export type DB = import('drizzle-orm/node-postgres').NodePgDatabase;
let pool: DB | undefined;
export const database = () => (pool ??= connectDb().db);
export class Invalid extends Error {}
export function requireThat(ok: unknown, message = 'Yêu cầu không hợp lệ hoặc đã hết hạn.'): asserts ok {
  if (!ok) throw new Invalid(message);
}
export function address(e: string) {
  const v = e.trim().toLowerCase();
  requireThat(z.email().safeParse(v).success, 'Email không hợp lệ.');
  return v;
}
export function encode(p: string) {
  requireThat(
    p.length >= 8 && Buffer.byteLength(p) <= 72,
    'Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte.',
  );
  return hash(p, 12);
}
const digest = (s: string) => createHash('sha256').update(s).digest('hex');
export async function issue(db: DB, userId: string, kind: string, minutes = 60 * 24 * 7) {
  const token = randomBytes(32).toString('hex');
  await db.transaction(async tx=>{
    await tx.insert(keys).values({digest:digest(token),userId,kind,expires:new Date(Date.now()+minutes*60000)});
    if(kind==='session') await tx.insert(activity).values({user:userId});
  });
  return token;
}
function valid(token: string, kind: string) {
  return and(eq(keys.digest, digest(token)), eq(keys.kind, kind), gt(keys.expires, new Date()));
}
export async function consume(db: DB, token: string, kind: string) {
  const [row] = await db.delete(keys).where(valid(token, kind)).returning();
  requireThat(row);
  return row.userId;
}
export async function register(db: DB, e: string, p: string) {
  const email = address(e),
    password = await encode(p);
  return db.transaction(async (tx) => {
    const [u] = await tx.insert(users).values({ email, password, registeredAt:new Date() }).onConflictDoNothing().returning();
    requireThat(u, 'Email đã được đăng ký.');
    return issue(tx, u.id, 'verify', 60);
  });
}
export const verify = (db: DB, t: string) =>
  db.transaction(async (tx) => {
    const id = await consume(tx, t, 'verify');
    await tx.update(users).set({ verified: true }).where(eq(users.id, id));
  });
export async function login(db: DB, e: string, p: string) {
  const [u] = await db
    .select()
    .from(users)
    .where(eq(users.email, address(e)));
  requireThat(
    Buffer.byteLength(p) <= 72 && u?.verified && u.password && (await compare(p, u.password)),
    'Kiểm tra email, mật khẩu và trạng thái xác minh.',
  );
  return db.transaction(async (tx) => {
    const [fresh] = await tx
      .select()
      .from(users)
      .where(and(eq(users.id, u.id), eq(users.password, u.password!)))
      .for('update');
    requireThat(fresh);
    return issue(tx, u.id, 'session');
  });
}
export async function current(db: DB, t: string) {
  if (!t) return undefined;
  const [u] = await db
    .select({ id: users.id, email: users.email, platform: users.platform, producer: users.producer })
    .from(keys)
    .innerJoin(users, eq(users.id, keys.userId))
    .where(valid(t, 'session'));
  return u;
}
export const logout = (db: DB, t: string) => db.delete(keys).where(valid(t, 'session'));
export function safeNext(path: unknown) {
  return typeof path === 'string' &&
    /^\/(?![\/\\])/.test(path) &&
    !Array.from(path).some((c) => c.charCodeAt(0) < 32)
    ? path
    : '/';
}
