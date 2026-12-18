import { eq } from 'drizzle-orm';
import { applications, shops, events, users } from './schema';
import { type DB, requireThat, Invalid } from './account';
import { latest, kinds } from './seller';
export const labels: Record<string, string> = {
  draft: 'Bản nháp',
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  returned: 'Cần bổ sung',
  rejected: 'Từ chối',
  appeal: 'Chờ quản trị viên xem xét',
};
export const overdue = (created: Date, now = Date.now()) => now - created.getTime() >= 48 * 3600000;
export async function shop(db: DB, owner: string) {
  return (await db.select().from(shops).where(eq(shops.owner, owner)))[0];
}
export async function decide(db: DB, actor: string, id: number, after: string, note: string) {
  const reason = note.trim();
  requireThat(reason && reason.length <= 500, 'Nhập lý do tối đa 500 ký tự.');
  try {
    await db.transaction(async (tx) => {
      const [user] = await tx.select().from(users).where(eq(users.id, actor)).for('update');
      const [a] = await tx.select().from(applications).where(eq(applications.id, id)).for('update');
      requireThat(a);
      const before = a.state,
        role = after === 'appeal' ? 'Customer' : user.platform;
      if (after === 'appeal') {
        requireThat(
          a.owner === actor &&
            before === 'rejected' &&
            !a.reason?.startsWith('Quản trị viên · ') &&
            (await latest(tx, actor)).id === id,
        );
      } else {
        requireThat(a.owner !== actor && ['approved', 'returned', 'rejected'].includes(after));
        requireThat(
          (role === 'Moderator' && before === 'pending') || (role === 'Admin' && before === 'appeal'),
        );
      }
      if (after === 'approved') {
        requireThat(a.profile.direct === 'yes' && kinds.some((k) => k === a.profile.kind));
        const registration = a.profile.registration.toUpperCase().replace(/\s/g, '');
        await tx
          .insert(shops)
          .values({ owner: a.owner, application: id, registration })
          .onConflictDoUpdate({ target: shops.owner, set: { application: id, registration } });
      }
      await tx
        .update(applications)
        .set({ state: after, reason: role === 'Admin' ? 'Quản trị viên · ' + reason : reason })
        .where(eq(applications.id, id));
      await tx
        .insert(events)
        .values({ actor, role: role!, target: 'application/' + id, before, after, reason });
    });
  } catch (e) {
    if (e instanceof Error && (e.cause as { code?: string })?.code === '23505')
      throw new Invalid('Mã đăng ký đã có gian hàng.');
    throw e;
  }
}
