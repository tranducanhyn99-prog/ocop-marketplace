import { it, expect } from 'vitest';
import { db, email } from './fixture';
import { googleLogin } from '../src/server/google';
import { current } from '../src/server/account';
it('validates state and provider, reuses the buyer', async () => {
  const claims = { email: email(), sub: crypto.randomUUID(), email_verified: true };
  const sign = (state: string, provider = async () => claims) =>
    googleLogin(db, 'expected', state, provider);
  await expect(sign('bad')).rejects.toThrow();
  await expect(
    sign('expected', async () => {
      throw Error('denied');
    }),
  ).rejects.toThrow();
  const a = await current(db, await sign('expected'));
  expect(a?.platform).toBeNull();
  expect(await current(db, await sign('expected'))).toEqual(a);
});
