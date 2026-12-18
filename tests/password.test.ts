import { it, expect, vi } from 'vitest';
import { db, email } from './fixture';
import { register, verify, login, current } from '../src/server/account';
import { requestReset, reset, change, revoke } from '../src/server/password';
it('revokes both sessions and consumes reset once', async () => {
  const e = email(),
    p = 'DemoPassword',
    n = 'ChangedPassword';
  await verify(db, await register(db, e, p));
  const a = await login(db, e, p),
    b = await login(db, e, p),
    u = (await current(db, a))!;
  await expect(change(db, u.id, 'wrong', n)).rejects.toThrow();
  await revoke(db, u.id);
  for (const s of [a, b]) expect(await current(db, s)).toBeUndefined();
  const t = (await requestReset(db, e))!;
  await reset(db, t, n);
  await expect(reset(db, t, p)).rejects.toThrow();
  await login(db, e, n);
  const expired = (await requestReset(db, e))!;
  vi.useFakeTimers({ toFake: ['Date'] });
  try {
    vi.setSystemTime(Date.now() + 16 * 60000);
    await expect(reset(db, expired, p)).rejects.toThrow();
  } finally {
    vi.useRealTimers();
  }
}, 15000);
