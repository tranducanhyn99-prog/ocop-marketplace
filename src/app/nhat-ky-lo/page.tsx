import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';
import { journal, addStep, confirmStep } from '../../server/production';
import { writeCaseEvidence } from '../../server/case-files';
async function author() {
  const ctx = await workspace();
  if (!ctx || !['Producer', 'CooperativeManager'].includes(ctx.active.role)) redirect('/khong-gian');
  return ctx;
}
async function submit(f: FormData) {
  'use server';
  const ctx = await author();
  try {
    if (f.get('id')) await confirmStep(database(), ctx.active, String(f.get('id')), f.get('action') === 'yes');
    else {
      const file = f.get('photo');
      if (!(file instanceof File)) throw new Invalid('Thiếu ảnh.');
      const { key } = await writeCaseEvidence(file);
      await addStep(database(), ctx.active, ctx.user.id, Object.fromEntries(f) as Record<string, string>, key);
    }
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/nhat-ky-lo?msg=' + encodeURIComponent(e.message));
  }
  redirect('/nhat-ky-lo');
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await author();
  const { rows, entries } = await journal(database(), ctx.active);
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>Nhật ký sản xuất</h1>
      <p role="status">{(await searchParams).msg}</p>
      {!rows.length ? (
        <p>Chưa có lô phù hợp.</p>
      ) : (
        <form action={submit}>
          <label>
            Lô và quy cách
            <select name="lot">
              {rows.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.code} · {x.sku}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ngày sản xuất
            <input required name="made" type="date" />
          </label>
          <label>
            Ngày thực hiện
            <input required name="day" type="date" />
          </label>
          <label>
            Công đoạn
            <textarea required name="description" maxLength={500} />
          </label>
          <label>
            Tên người sản xuất công khai
            <input required name="alias" maxLength={100} />
          </label>
          <label>
            Vùng nguyên liệu
            <input name="region" required maxLength={100} />
          </label>
          <label>
            Ảnh minh chứng riêng tư, tối đa 500 KB
            <input required type="file" name="photo" accept="image/png,image/jpeg" />
          </label>
          <label>
            <input type="checkbox" name="visible" value="1" /> Hiện nội dung đã xác nhận trên QR. Ảnh luôn riêng
            tư.
          </label>
          <button>{ctx.active.role === 'Producer' ? 'Ghi công đoạn' : 'Gửi thành viên xác nhận'}</button>
        </form>
      )}
      {entries.map((x) => (
        <article key={x.id}>
          <h2>
            {rows.find((r) => r.id === x.lot)?.code} · {x.day}
          </h2>
          <p>
            {x.alias} · {x.region} · Sản xuất {x.made}
          </p>
          <p>{x.description}</p>
          <p>
            {x.visible ? 'Đề nghị công khai' : 'Riêng tư'} ·{' '}
            {x.state === 'confirmed' ? 'Đã xác nhận' : x.state === 'pending' ? 'Chờ xác nhận' : 'Từ chối'}
          </p>
          <a href={'/api/minh-chung?kind=step&id=' + x.id}>Tải ảnh minh chứng</a>
          {x.state === 'pending' && ctx.active.role === 'Producer' && (
            <form action={submit}>
              <input type="hidden" name="id" value={x.id} />
              <button name="action" value="yes">
                Xác nhận
              </button>
              <button name="action" value="no">
                Từ chối
              </button>
            </form>
          )}
        </article>
      ))}
    </main>
  );
}
