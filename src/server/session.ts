import { cookies, headers } from 'next/headers';
import { current, database } from './account';
import { grantKey, grantsFor } from './access';
import { events } from './schema';
export async function token() {
  return (await cookies()).get('mv-session')?.value || '';
}
export async function viewer() {
  const value = await token();
  return value ? current(database(), value) : undefined;
}
export async function workspace() {
  const user = await viewer();
  if (!user) return undefined;
  const grants = await grantsFor(database(), user);
  const selected = (await cookies()).get('mv-active-role')?.value;
  return { user, grants, active: grants.find((grant) => grantKey(grant) === selected) ?? grants[0] };
}

export async function selectWorkspace(key: string) {
  const context = await workspace();
  if (!context) return false;
  const next = context.grants.find((grant) => grantKey(grant) === key);
  await database().insert(events).values({
    actor: context.user.id, role: context.active.role, target: 'workspace/' + context.user.id,
    before: grantKey(context.active), after: next ? grantKey(next) : grantKey(context.active),
    reason: 'Chuyển vai trò', result: next ? 'success' : 'denied',
  });
  if (!next) return false;
  (await cookies()).set('mv-active-role', grantKey(next), {
    httpOnly: true, sameSite: 'lax', path: '/', secure: process.env.MV_HTTPS === '1' || (await headers()).get('x-forwarded-proto') === 'https',
  });
  return true;
}

export async function session(t: string) {
  (await cookies()).delete('mv-active-role');
  const h = await headers();
  (await cookies()).set('mv-cart-session', crypto.randomUUID(), {
    path: '/', sameSite: 'lax', maxAge: 604800,
    secure: process.env.MV_HTTPS === '1' || h.get('x-forwarded-proto') === 'https',
  });
  (await cookies()).set('mv-session', t, {
    httpOnly: true,
    path: '/',
    secure: h.get('x-forwarded-proto') === 'https' || process.env.MV_HTTPS === '1',
    sameSite: 'lax',
    maxAge: t ? 604800 : 0,
  });
}
