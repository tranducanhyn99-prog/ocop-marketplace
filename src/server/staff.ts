import { eq, and, inArray, or } from 'drizzle-orm';
import { users, shops, invitations, events, applications } from './schema';
import { type DB, requireThat, address } from './account';
import { shop } from './review';
export const jobs = { WarehouseStaff: 'Nhân viên kho', OrderStaff: 'Xử lý đơn', FinanceStaff:'Tài chính' };
export const invite = (db: DB, actor: string, email: string, role: string) =>
  db.transaction(async (tx) => {
    const s = await shop(tx, actor);
    requireThat(s && Object.hasOwn(jobs, role));
    const [member] = await tx
      .select()
      .from(users)
      .where(eq(users.email, address(email)))
      .for('update');
    requireThat(
      member?.verified && member.id !== actor,
      'Cần tài khoản đã xác minh khác chủ gian hàng.',
    );
    const [existing] = await tx
      .select()
      .from(invitations)
      .where(
        and(
          eq(invitations.member, member.id),
          eq(invitations.shop, s.id),
          inArray(invitations.status, ['pending', 'active']),
        ),
      );
    requireThat(!existing, 'Đã mời hoặc đang làm việc.');
    const [row] = await tx
      .insert(invitations)
      .values({ member: member.id, shop: s.id, role, status: 'pending' })
      .returning();
    await tx
      .insert(events)
      .values({
        actor,
        role: 'Seller',
        target: 'invitation/' + row.id,
        before: 'none',
        after: 'pending',
        reason: 'Mời ' + role,
      });
    return row;
  });
export const respond = (db: DB, actor: string, id: string, after: string) =>
  db.transaction(async (tx) => {
    await tx.select().from(users).where(eq(users.id, actor)).for('update');
    const [i] = await tx.select().from(invitations).where(eq(invitations.id, id)).for('update');
    requireThat(i);
    const revoke = after === 'revoked';
    if (revoke)
      requireThat((await shop(tx, actor))?.id === i.shop && ['pending', 'active'].includes(i.status));
    else {
      requireThat(
        i.member === actor && i.status === 'pending' && ['active', 'declined'].includes(after),
      );
      if (after === 'active') {
        const [existing] = await tx
          .select()
          .from(invitations)
          .where(and(eq(invitations.member, actor), eq(invitations.status, 'active')));
        requireThat(!existing, 'Mỗi nhân viên chỉ làm việc tại một gian hàng.');
      }
    }
    await tx.update(invitations).set({ status: after }).where(eq(invitations.id, id));
    await tx
      .insert(events)
      .values({
        actor,
        role: revoke ? 'Seller' : 'Customer',
        target: 'invitation/' + id,
        before: i.status,
        after,
        reason: after + ' ' + i.role,
      });
  });
export async function allowed(db: DB, user: string, target: string, action: string) {
  const [row] = await db
    .select()
    .from(invitations)
    .where(
      and(eq(invitations.shop, target), eq(invitations.member, user), eq(invitations.status, 'active')),
    );
  return (
    (row?.role === 'WarehouseStaff' && action === 'inventory:manage') ||
    (row?.role === 'OrderStaff' && action === 'orders:fulfill') ||
    (row?.role === 'FinanceStaff' && ['revenue:read','settlement:manage','refund:manage'].includes(action))
  );
}
export function roster(db: DB, id: string) {
  return db
    .select({
      invitation: invitations,
      owner: shops.owner,
      email: users.email,
      profile: applications.profile,
    })
    .from(invitations)
    .innerJoin(shops, eq(shops.id, invitations.shop))
    .innerJoin(applications, eq(applications.id, shops.application))
    .innerJoin(users, eq(users.id, invitations.member))
    .where(
      and(
        or(eq(shops.owner, id), eq(invitations.member, id)),
        inArray(invitations.status, ['pending', 'active']),
      ),
    );
}
