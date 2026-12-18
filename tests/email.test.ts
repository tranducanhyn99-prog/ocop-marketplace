import { it, expect } from 'vitest';
import { db, email } from './fixture';
import { register, verify, login, current, logout, safeNext } from '../src/server/account';
it('requires one verification and revokes the session', async () => {
  const e = email(),
    p = 'MatkhauDemo1',
    t = await register(db, e, p);
  await expect(login(db, e, p)).rejects.toThrow();
  await verify(db, t);
  await expect(verify(db, t)).rejects.toThrow();
  const s = await login(db, e, p);
  expect((await current(db, s))?.email).toBe(e);
  await logout(db, s);
  expect(await current(db, s)).toBeUndefined();
  expect(safeNext('//evil.org')).toBe('/');
  expect(safeNext('/?p=1')).toBe('/?p=1');
});
