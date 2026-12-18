import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '../../server/session';
import { database, Invalid } from '../../server/account';
import { shop } from '../../server/review';
import { invite, respond, roster, jobs } from '../../server/staff';
import '../tai-khoan/style.css';
async function update(f: FormData) {
  'use server';
  const u = await viewer(),
    v = (k: string) => String(f.get(k) || '');
  if (!u) redirect('/tai-khoan');
  try {
    if (v('action') === 'invite') await invite(database(), u.id, v('email'), v('role'));
    else await respond(database(), u.id, v('id'), v('action'));
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/nhan-vien?msg=' + encodeURIComponent(e.message));
  }
  redirect('/nhan-vien?msg=' + encodeURIComponent('Đã cập nhật.'));
}
export default async function Team({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const u = await viewer(),
    q = await searchParams;
  if (!u) redirect('/tai-khoan?next=/nhan-vien');
  const s = await shop(database(), u.id),
    list = await roster(database(), u.id);
  return (
    <main className="account">
      <Link href="/tai-khoan">← Tài khoản</Link>
      <h1>Nhân viên và lời mời</h1>
      <p>Mỗi nhân viên làm tại một gian hàng. Quyền kho và xử lý đơn không gồm xem doanh thu.</p>
      {q.msg && <p role="status">{q.msg}</p>}
      {s && (
        <form action={update}>
          <label>
            Email nhân viên
            <input type="email" name="email" required />
          </label>
          <label>
            Công việc
            <select name="role">
              {Object.entries(jobs).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <button name="action" value="invite">
            Gửi lời mời
          </button>
        </form>
      )}
      {!list.length && <p>Chưa có lời mời.</p>}
      {list.map(({ invitation: i, owner, email, profile }) => (
        <form key={i.id} action={update}>
          <input type="hidden" name="id" value={i.id} />
          <strong>{u.id === owner ? email : profile.name}</strong>
          {jobs[i.role as keyof typeof jobs]} ·{' '}
          {i.status === 'active' ? 'Đang làm việc' : 'Chờ xác nhận'}
          {u.id === owner ? (
            <button name="action" value="revoked">
              Thu hồi
            </button>
          ) : (
            i.status === 'pending' && (
              <>
                <button name="action" value="active">
                  Chấp nhận
                </button>
                <button name="action" value="declined">
                  Từ chối
                </button>
              </>
            )
          )}
        </form>
      ))}
    </main>
  );
}
