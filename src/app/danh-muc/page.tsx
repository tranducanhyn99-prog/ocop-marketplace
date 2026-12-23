import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';
import { categories, editCategory } from '../../server/categories';
async function submit(form: FormData) {
  'use server';
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan');
  try {
    await editCategory(database(), ctx.active, ctx.user.id, Object.fromEntries(form) as Record<string, string>);
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/danh-muc?msg=' + encodeURIComponent(e.message));
  }
  redirect('/danh-muc?msg=Đã%20lưu');
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await workspace();
  if (!ctx || !['Seller', 'CooperativeManager', 'Admin'].includes(ctx.active.role)) redirect('/khong-gian');
  const admin = ctx.active.role === 'Admin',
    rows = await categories(database(), admin);
  function editor(row?: (typeof rows)[number]) {
    return (
      <form action={submit}>
        <input type="hidden" name="id" value={row?.id ?? ''} />
        <label>
          Tên ngành hàng
          <input required name="name" defaultValue={row?.name} maxLength={100} />
        </label>
        <label>
          Danh mục cha
          <select name="parent" defaultValue={row?.parent ?? ''}>
            <option value="">Cấp đầu</option>
            {rows
              .filter((x) => x.id !== row?.id && x.state !== 'pending')
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.label}
                </option>
              ))}
          </select>
        </label>
        {admin && (
          <>
            <label>
              Thứ tự
              <input name="rank" type="number" min={0} max={9999} defaultValue={row?.rank ?? 0} />
            </label>
            <label>
              <input type="checkbox" name="hidden" defaultChecked={row?.state === 'hidden'} />
              Ẩn cả nhánh
            </label>
          </>
        )}
        <button name="action" value={admin ? (row ? 'save' : 'add') : 'suggest'}>
          {admin
            ? row
              ? row.state === 'pending'
                ? 'Duyệt đề xuất'
                : 'Lưu thay đổi'
              : 'Thêm danh mục'
            : 'Gửi đề xuất'}
        </button>
        {row?.state === 'pending' && (
          <button name="action" value="decline">
            Từ chối
          </button>
        )}
      </form>
    );
  }
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>{admin ? 'Quản lý ngành hàng' : 'Đề xuất ngành hàng'}</h1>
      <p role="status">{(await searchParams).msg}</p>
      {editor()}
      {admin &&
        rows.map((x) => (
          <details key={x.id}>
            <summary>
              {x.label} {x.state === 'pending' ? '· Chờ duyệt' : x.state === 'hidden' ? '· Đã ẩn' : ''}
            </summary>
            {editor(x)}
          </details>
        ))}
    </main>
  );
}
