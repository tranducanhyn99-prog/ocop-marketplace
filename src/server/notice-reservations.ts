import { and, eq, notExists } from 'drizzle-orm';
import type { DB } from './account';
import { inbox } from './operations';
import { noticeAssignments, users } from './schema';

// Persistence only. No client action may call this before the claim policy is approved.
// A visible queue item is necessary, but visibility alone never grants permission to claim.
export async function reserveNotice(
  db: DB, key: string, owner: string, role: 'Moderator' | 'SupportStaff' | 'Admin',
) {
  return db.transaction(async tx => {
    const [member] = await tx.select({ id: users.id }).from(users)
      .where(and(eq(users.id, owner), eq(users.platform, role))).for('share');
    if (!member) return false;
    const visible = await inbox(tx, { role, scope: { kind: 'platform' } }, owner);
    if (!visible.some(item => item.queueKey === key)) return false;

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
