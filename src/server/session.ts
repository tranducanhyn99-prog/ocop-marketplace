import { cookies, headers } from 'next/headers';
import { current, database } from './account';
export async function token() {
  return (await cookies()).get('mv-session')?.value || '';
}
export async function viewer() {
  const value = await token();
  return value ? current(database(), value) : undefined;
}
export async function session(t: string) {
  const h = await headers();
  (await cookies()).set('mv-session', t, {
    httpOnly: true,
    path: '/',
    secure: h.get('x-forwarded-proto') === 'https' || process.env.MV_HTTPS === '1',
    sameSite: 'lax',
    maxAge: t ? 604800 : 0,
  });
}
