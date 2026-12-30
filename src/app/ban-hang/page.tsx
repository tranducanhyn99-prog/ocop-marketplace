import { CatalogPhoto } from '../catalog-photo';
import { labels, shop } from '../../server/review';
import { decision } from './decision';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { viewer } from '../../server/session';
import { database, Invalid } from '../../server/account';
import { provinces } from '../../server/provinces';
import { latest, apply, kinds, fields, attachments } from '../../server/seller';
import '../tai-khoan/style.css';
async function save(f: FormData) {
  'use server';
  const u = await viewer();
  if (!u) redirect('/tai-khoan?next=/ban-hang');
  const data = Object.fromEntries(
    [...Object.keys(fields), 'kind', 'direct', 'province', 'publicStory', 'publicRegion', 'publicContact', 'publicPhoto'].map((k) => [k, String(f.get(k) || '')]),
  );
  try {
    await apply(database(), u.id, data, f.get('mode') === 'send', f);
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/ban-hang?msg=' + encodeURIComponent(e.message));
  }
  redirect('/ban-hang');
}
export default async function Seller({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const u = await viewer();
  if (!u) redirect('/tai-khoan?next=/ban-hang');
  const a = await latest(database(), u.id),
    p = a?.profile || {},
    q = await searchParams;
  return (
    <main className="account">
      <Link href="/tai-khoan">← Tài khoản</Link>
      <h1>Đăng ký bán hàng</h1>
      <p>Chỉ dùng hồ sơ giả lập. Lưu nháp trước khi gửi để giữ thông tin.</p>
      {q.msg && <p role="status">{q.msg}</p>}
      {a && (
        <p role="status">
          {labels[a.state]} {a.reason}
        </p>
      )}
      {(await shop(database(), u.id)) && (
        <p>Gian hàng đang hoạt động. Thay đổi chỉ áp dụng sau khi duyệt.</p>
      )}
      {a?.state === 'rejected' && (
        <form action={decision}>
          <input type="hidden" name="id" value={a.id} />
          <label>
            Lý do đề nghị xem xét
            <input name="reason" required maxLength={500} />
          </label>
          <button name="action" value="appeal">
            Gửi quản trị viên
          </button>
        </form>
      )}
      <form action={save}>
        <label>
          Loại chủ thể
          <select name="kind" defaultValue={p.kind}>
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>Tỉnh/thành sản xuất<select name="province" defaultValue={p.province ?? ''}><option value="">Chọn tỉnh/thành</option>{Object.entries(provinces).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
        {a && p.publicPhoto && <CatalogPhoto shop draft id={String(a.id)} photo={p.publicPhoto} width={240} height={135} alt="Ảnh bìa đã chọn"/>}
        <label>Ảnh bìa công khai sau duyệt · tối đa 1 MB<input type="file" name="cover" accept="image/jpeg,image/png,image/webp"/></label>
        <small>Chỉ dùng ảnh giới thiệu. Ảnh này tách riêng với ảnh cơ sở và hồ sơ nguồn gốc.</small>
        <label>Ảnh công khai mẫu<select name="publicPhoto" defaultValue="keep"><option value="keep">Giữ ảnh hiện tại</option><option value="">Không ảnh</option><option value="hills">Đồi và vùng nguyên liệu</option></select></label>
        <label>Câu chuyện công khai<input name="publicStory" defaultValue={p.publicStory}/></label>
        <label>Vùng nguyên liệu công khai<input name="publicRegion" defaultValue={p.publicRegion}/></label>
        <label>Liên hệ công khai<input name="publicContact" defaultValue={p.publicContact}/></label>
        {Object.entries(fields).map(([k, v]) => (
          <label key={k}>
            {v}
            <input maxLength={1000} name={k} defaultValue={p[k]} />
          </label>
        ))}
        {Object.entries(attachments).map(([k, v]) => (
          <div key={k}>
            <label>
              {v} · tối đa 400 KB
              <input
                type="file"
                name={k}
                accept={k === 'photo' ? 'image/png,image/jpeg' : 'application/pdf,text/plain'}
              />
            </label>
            {a?.files[k] && <a href={'/api/documents?id=' + a.id + '&kind=' + k}>Tải bản đã lưu</a>}
          </div>
        ))}
        <label>
          Trực tiếp sản xuất
          <select name="direct" defaultValue={p.direct}>
            <option value="no">Chưa xác nhận</option>
            <option value="yes">Tôi xác nhận</option>
          </select>
        </label>
        <button name="mode" value="draft">
          Lưu nháp
        </button>
        <button name="mode" value="send">
          Gửi xét duyệt
        </button>
      </form>
    </main>
  );
}
