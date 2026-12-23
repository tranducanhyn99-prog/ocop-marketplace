import { it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { db, email, buyer, sample, files } from './fixture';
import { apply, latest } from '../src/server/seller';
import { decide, shop } from '../src/server/review';
import { changeCooperative, phase3Data, publicShop } from '../src/server/cooperative';
import { users, events } from '../src/server/schema';

async function cooperative() {
  const owner = await buyer(email()),
    mod = await buyer(email(), 'Moderator');
  const profile = { ...sample(), province: '46' };
  const initial = await apply(db, owner.id, profile, true, files());
  const approve = (id: number) => decide(db, mod.id, id, 'approved', 'Đã kiểm tra');
  await approve(initial.id);
  const store = await shop(db, owner.id);
  const manager = { role: 'CooperativeManager', scope: { kind: 'cooperative', id: store.id } } as const;
  async function invite() {
    const [p] = await db.insert(users).values({ email: email(), producer: true, verified: true }).returning();
    const g = { role: 'Producer', scope: { kind: 'self', id: p.id } } as const;
    await changeCooperative(db, g, { action: 'site', province: '46', address: 'Vườn mẫu' });
    await changeCooperative(db, g, { action: 'invite', cooperative: store.id });
    const id = (await phase3Data(db, g)).rows[0].id;
    return {
      accept: () => changeCooperative(db, manager, { action: 'accept', id }),
      leave: () => changeCooperative(db, g, { action: 'leave', id }),
      status: async () => (await phase3Data(db, g)).rows[0].status,
    };
  }
  const submit = (changes: Record<string, string>) => apply(db, owner.id, { ...profile, ...changes }, true);
  return { owner, mod, initial, store, approve, submit, invite };
}
it.each<Record<string, string>>([{ province: '' }])(
  'preserves the approved shop and pending request while a member is active: %j',
  async (changes) => {
    const c = await cooperative(),
      m = await c.invite();
    await m.accept();
    const next = await c.submit(changes);
    await expect(c.approve(next.id)).rejects.toThrow(/liên kết HTX/);
    expect(await latest(db, c.owner.id)).toMatchObject({ id: next.id, state: 'pending' });
    expect(await shop(db, c.owner.id)).toEqual(c.store);
    expect(await publicShop(db, c.store.id)).toMatchObject({ kind: 'HTX', provinceCode: '46' });
    expect(await m.status()).toBe('active');
    expect(
      await db
        .select()
        .from(events)
        .where(eq(events.target, 'application/' + next.id)),
    ).toHaveLength(0);
    await decide(db, c.mod.id, next.id, 'returned', 'Cần điều chỉnh');
  },
);
it('allows an address edit within the province and a move only after the last membership ends', async () => {
  const c = await cooperative(),
    a = await c.invite(),
    b = await c.invite();
  await a.accept();
  await b.accept();
  const same = await c.submit({ place: 'Vườn mới ở Huế' });
  await c.approve(same.id);
  expect((await shop(db, c.owner.id)).application).toBe(same.id);
  await a.leave();
  const move = await c.submit({ province: '48' });
  await expect(c.approve(move.id)).rejects.toThrow(/liên kết HTX/);
  await b.leave();
  await c.approve(move.id);
  expect(await publicShop(db, c.store.id)).toMatchObject({ provinceCode: '48' });
});
it('checks again on Admin appeal even when membership started after submission', async () => {
  const c = await cooperative(),
    m = await c.invite();
  const next = await c.submit({ province: '48' });
  await decide(db, c.mod.id, next.id, 'rejected', 'Kiểm tra lại');
  await decide(db, c.owner.id, next.id, 'appeal', 'Đã bổ sung');
  await m.accept();
  const admin = await buyer(email(), 'Admin');
  await expect(decide(db, admin.id, next.id, 'approved', 'Duyệt lại')).rejects.toThrow(/liên kết HTX/);
  expect((await latest(db, c.owner.id)).state).toBe('appeal');
});
