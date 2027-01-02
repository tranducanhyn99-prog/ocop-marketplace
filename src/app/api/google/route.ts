import { OAuth2Client } from 'google-auth-library';
import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { session } from '../../../server/session';
import { googleLogin } from '../../../server/google';
import { database, Invalid, safeNext } from '../../../server/account';
export async function GET(req: Request) {
  const { GOOGLE_CLIENT_ID: id, GOOGLE_CLIENT_SECRET: secret, GOOGLE_REDIRECT_URI: uri } = process.env;
  const q = new URL(req.url).searchParams,
    jar = await cookies();
  const start = q.has('start');
  const next = safeNext(start ? q.get('next') : jar.get('mv-google-next')?.value);
  function fail(msg: string): never {
    redirect('/tai-khoan?' + new URLSearchParams({ msg, next }));
  }
  if (!id || !secret || !uri) return fail('Demo chưa cấu hình Google.');
  const client = new OAuth2Client(id, secret, uri);
  if (start) {
    const state = randomBytes(32).toString('hex');
    const options = {
      httpOnly: true,
      sameSite: 'lax' as const,
      secure: uri.startsWith('https:'),
      maxAge: 300,
      path: '/api/google',
    };
    jar.set('mv-state', state, options);
    jar.set('mv-google-next', next, options);
    redirect(client.generateAuthUrl({ scope: ['openid', 'email'], state }));
  }
  const expected = jar.get('mv-state')?.value || '';
  jar.set('mv-state', '', { maxAge: 0, path: '/api/google' });
  jar.set('mv-google-next', '', { maxAge: 0, path: '/api/google' });
  if (q.has('error')) return fail('Đã hủy đăng nhập Google.');
  try {
    const t = await googleLogin(database(), expected, q.get('state') || '', async () => {
      const { tokens } = await client.getToken(q.get('code') || '');
      if (!tokens.id_token) return;
      return (await client.verifyIdToken({ idToken: tokens.id_token, audience: id })).getPayload();
    });
    await session(t);
  } catch (err) {
    return fail(err instanceof Invalid ? err.message : 'Không thể đăng nhập Google. Hãy thử lại.');
  }
  redirect(next);
}
