import { it, expect } from 'vitest';
import { db, email } from './fixture';
import { buyer, sample, files } from './fixture';
import { apply } from '../src/server/seller';
import { decide, shop, overdue } from '../src/server/review';
it('separates appeal from moderation and preserves approved version', async () => {
  const u = await buyer(email()),
    m = await buyer(email(), 'Moderator'),
    admin = await buyer(email(), 'Admin');
  const p = sample(),
    a = await apply(db, u.id, p, true, files());
  expect(overdue(a.created, a.created.getTime() + 48 * 3600000)).toBe(true);
  await expect(decide(db, u.id, a.id, 'approved', 'ok')).rejects.toThrow();
  await decide(db, m.id, a.id, 'rejected', 'Quản trị viên · thiếu');
  await decide(db, u.id, a.id, 'appeal', 'đã đủ');
  await expect(decide(db, m.id, a.id, 'approved', 'ok')).rejects.toThrow();
  await decide(db, admin.id, a.id, 'approved', 'ok');
  const b = await apply(db, u.id, { ...p, bank: 'new' }, true);
  expect((await shop(db, u.id))?.application).toBe(a.id);
  await decide(db, m.id, b.id, 'approved', 'ok');
  expect((await shop(db, u.id))?.application).toBe(b.id);
  const c = await apply(db, (await buyer(email())).id, p, true, files());
  await expect(decide(db, m.id, c.id, 'approved', 'ok')).rejects.toThrow();
});
