import { and, eq, notExists } from 'drizzle-orm';
import type { DB } from './account';
import { inbox } from './operations';
import { noticeAssignments, users } from './schema';

// The caller must derive the identity and active role from the session.
type QueueRole = 'Moderator' | 'SupportStaff' | 'Admin';

export function reserveNotice(db: DB, key: string, owner: string, role: QueueRole) {
  return changeReservation(db, key, owner, role, 'claim');
}

export function releaseNotice(db: DB, key: string, owner: string, role: QueueRole) {
  return changeReservation(db, key, owner, role, 'release');
}

async function changeReservation(
  db: DB, key: string, owner: string, role: QueueRole, action: 'claim' | 'release',
) {
  return db.transaction(async tx => {
    const [member] = await tx.select({ id: users.id }).from(users)
      .where(and(eq(users.id, owner), eq(users.platform, role))).for('share');
    if (!member) return false;
    const visible = await inbox(tx, { role, scope: { kind: 'platform' } }, owner);
    if (!visible.some(item => item.queueKey === key && item.canHandle)) return false;

    if (action === 'release') {
      const removed = await tx.delete(noticeAssignments).where(and(
        eq(noticeAssignments.key, key), eq(noticeAssignments.owner, owner),
        eq(noticeAssignments.role, role),
      )).returning({ key: noticeAssignments.key });
      return removed.length === 1;
    }

    // PostgreSQL serializes conflicts on the resource + stage, including concurrent
    // attempts to replace a reservation whose holder has lost their role.
    const current = tx.select({ id: users.id }).from(users).where(and(
      eq(users.id, noticeAssignments.owner), eq(users.platform, noticeAssignments.role),
    ));
    const rows = await tx.insert(noticeAssignments).values({ key, owner, role })
      .onConflictDoUpdate({
        target: noticeAssignments.key,
        set: { owner, role, claimedAt: new Date() },
        setWhere: notExists(current),
      }).returning({ key: noticeAssignments.key });
    return rows.length === 1;
  });
}
