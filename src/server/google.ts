import { eq } from 'drizzle-orm';
import { type DB, requireThat, address, issue } from './account';
import { users } from './schema';
type Claims = { sub: string; email?: string; email_verified?: boolean };
export async function googleLogin(
  db: DB,
  expected: string,
  state: string,
  exchange: () => Promise<Claims | undefined>,
) {
  requireThat(expected && expected === state);
  const c = await exchange();
  requireThat(c?.sub && c.email_verified && c.email);
  const email = address(c.email);
  return db.transaction(async (tx) => {
    await tx.insert(users).values({ email, registeredAt:new Date(), google: c.sub, verified: true }).onConflictDoNothing();
    const [u] = await tx.select().from(users).where(eq(users.google, c.sub));
    requireThat(u && u.email === email, 'Email đã dùng với cách đăng nhập khác.');
    return issue(tx, u.id, 'session');
  });
}
