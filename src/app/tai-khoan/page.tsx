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
      {q.reset && (
        <form action={submit}>
          <input type="hidden" name="code" value={q.reset} />
          <label>
            Mật khẩu mới
            <input type="password" name="password" required />
          </label>
          <button name="action" value="reset">
            Đặt lại mật khẩu
          </button>
        </form>
      )}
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
          {(u.platform === 'Moderator' || u.platform === 'Admin') && (
            <Link href="/kiem-duyet">Xét hồ sơ</Link>
          )}
          <Link href="/ban-hang">Đăng ký bán hàng</Link>
          <Link href="/nhan-vien">Nhân viên và lời mời</Link>
          <Link href="/khong-gian">Không gian làm việc</Link>
          <Link href="/dia-chi">Địa chỉ và điện thoại</Link>
          <details>
            <summary>Đổi mật khẩu</summary>
            <form action={submit}>
              <label>
                Mật khẩu cũ
                <input type="password" name="old" required />
              </label>
              <label>
                Mật khẩu mới
                <input type="password" name="password" required />
              </label>
              <button name="action" value="change">
                Lưu và đăng xuất
              </button>
            </form>
          </details>
          <form action={submit}>
            <button name="action" value="all">
              Đăng xuất mọi thiết bị
            </button>
          </form>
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
          <details>
            <summary>Quên mật khẩu?</summary>
            <form action={submit}>
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              <button name="action" value="forgot">
                Gửi liên kết
              </button>
            </form>
          </details>
          <a href="/api/google?start=1">Đăng nhập bằng Google</a>
          <small>Demo dùng thư mô phỏng. Chỉ nhập dữ liệu giả lập.</small>
        </>
      )}
    </main>
  );
}
