import { it, expect } from 'vitest';
import { db, email } from './fixture';
import { buyer, files, sample } from './fixture';
import { apply } from '../src/server/seller';
import { shop, decide } from '../src/server/review';
import { invite, respond, allowed } from '../src/server/staff';
it('permits one shop, scoped operations, no revenue, immediate revocation', async () => {
  const m = await buyer(email(), 'Moderator'),
    u = await buyer(email());
  async function owner() {
    const o = await buyer(email()),
      a = await apply(db, o.id, sample(), true, files());
    await decide(db, m.id, a.id, 'approved', 'OK');
    return o;
  }
  const a = await owner(),
    b = await owner(),
    s = await shop(db, a.id);
  const i = await invite(db, a.id, u.email, 'OrderStaff'),
    j = await invite(db, b.id, u.email, 'WarehouseStaff');
  await expect(respond(db, b.id, i.id, 'active')).rejects.toThrow();
  await respond(db, u.id, i.id, 'active');
  await expect(respond(db, u.id, j.id, 'active')).rejects.toThrow();
  expect(await allowed(db, u.id, s.id, 'orders:fulfill')).toBe(true);
  expect(await allowed(db, u.id, s.id, 'revenue:read')).toBe(false);
  await respond(db, a.id, i.id, 'revoked');
  expect(await allowed(db, u.id, s.id, 'orders:fulfill')).toBe(false);
});
