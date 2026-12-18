'use server';
import { redirect } from 'next/navigation';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { database, Invalid, login, logout, register, safeNext, verify } from '../../server/account';
import { session, token } from '../../server/session';
async function mail(email: string, key: string, t: string) {
  await mkdir('.mv-private/mail', { recursive: true, mode: 0o700 });
  await writeFile('.mv-private/mail/' + randomUUID() + '.txt', email + '\n/tai-khoan?' + key + '=' + t, {
    mode: 0o600,
  });
}
export async function submit(f: FormData) {
  const v = (k: string) => String(f.get(k) ?? ''),
    action = v('action'),
    db = database(),
    e = v('email'),
    p = v('password'),
    next = safeNext(v('next'));
  let msg = 'Đã đăng xuất.';
  try {
    switch (action) {
      case 'register':
        await mail(e, 'verify', (await register(db, e, p)) + '&next=' + encodeURIComponent(next));
        msg = 'Mở thư mô phỏng để xác minh trong 60 phút.';
        break;
      case 'verify':
        await verify(db, v('code'));
        msg = 'Đã xác minh. Bạn có thể đăng nhập.';
        break;
      case 'login':
        await session(await login(db, e, p));
        redirect(next);
      case 'logout':
        await logout(db, await token());
        await session('');
        break;
      default:
        throw new Invalid('Thao tác không hợp lệ.');
    }
  } catch (err) {
    if (!(err instanceof Invalid)) throw err;
    msg = err.message;
  }
  redirect('/tai-khoan?' + new URLSearchParams({ msg, next }));
}
