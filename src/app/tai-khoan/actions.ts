'use server';
import { redirect, RedirectType } from 'next/navigation';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { database, Invalid, login, logout, register, safeNext, verify } from '../../server/account';
import { requestReset, reset, change, revoke } from '../../server/password';
import { session, token, viewer } from '../../server/session';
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
        redirect(next, RedirectType.replace);
      case 'forgot': {
        const t = await requestReset(db, e);
        if (t) await mail(e, 'reset', t);
        msg = 'Nếu email hợp lệ, thư mô phỏng có liên kết dùng trong 15 phút.';
        break;
      }
      case 'reset':
        await reset(db, v('code'), p);
        await session('');
        msg = 'Đã đặt lại mật khẩu.';
        break;
      case 'all':
      case 'change': {
        const u = await viewer();
        if (!u) throw new Invalid('Cần đăng nhập.');
        if (action === 'all') await revoke(db, u.id);
        else await change(db, u.id, v('old'), p);
        await session('');
        msg = 'Đã cập nhật và đăng xuất mọi thiết bị.';
        break;
      }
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
