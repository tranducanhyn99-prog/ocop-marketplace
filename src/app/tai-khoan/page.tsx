import Link from 'next/link';
import { viewer } from '../../server/session';
import { safeNext } from '../../server/account';
import { submit } from './actions';
import './style.css';
export default async function Account({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams,
    u = await viewer(),
    next = safeNext(q.next || '/tai-khoan');
  return (
    <main className="account">
      <Link href="/">← Miền Việt</Link>
      <h1>{u ? 'Tài khoản' : 'Chào bạn'}</h1>
      {q.msg && <p role="status">{q.msg}</p>}
      {q.verify && (
        <form action={submit}>
          <input type="hidden" name="next" value={next} />
          <input type="hidden" name="code" value={q.verify} />
          <button name="action" value="verify">
            Xác minh email
          </button>
        </form>
      )}
      {u ? (
        <>
          <p>{u.email}</p>
          <form action={submit}>
            <button name="action" value="logout">
              Đăng xuất
            </button>
          </form>
        </>
      ) : (
        <>
          <form action={submit}>
            <input type="hidden" name="next" value={next} />
            <label>
              Email
              <input name="email" type="email" required />
            </label>
            <label>
              Mật khẩu
              <input name="password" type="password" minLength={8} required />
            </label>
            <button name="action" value="login">
              Đăng nhập
            </button>
            <button name="action" value="register">
              Tạo tài khoản
            </button>
          </form>
          <small>Demo dùng thư mô phỏng. Chỉ nhập dữ liệu giả lập.</small>
        </>
      )}
    </main>
  );
}
