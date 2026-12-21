import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';
import { and, eq, isNotNull, inArray } from 'drizzle-orm';
import { products, productCertificates, certificateRequests } from '../../server/schema';
import { renewal, submitCertificate } from '../../server/certification';
import { shopId } from '../../server/revisions';
import { writeCaseEvidence } from '../../server/case-files';
async function seller() {
  const ctx = await workspace();
  if (!ctx || !['Seller', 'CooperativeManager'].includes(ctx.active.role)) redirect('/khong-gian');
  return ctx;
}
async function submit(f: FormData) {
  'use server';
  const ctx = await seller();
  try {
    const file = f.get('proof');
    if (!(file instanceof File)) throw new Invalid('Thiếu ảnh');
    const { key } = await writeCaseEvidence(file);
    await submitCertificate(
      database(),
      ctx.active,
      ctx.user.id,
      Object.fromEntries(f) as Record<string, string>,
      key,
    );
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/ho-so-ocop?msg=' + encodeURIComponent(e.message));
  }
  redirect('/ho-so-ocop');
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await seller(),
    db = database(),
    shop = shopId(ctx.active);
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.shop, shop), isNotNull(products.published)));
  const ids = rows.map((p) => p.id);
  const certs = await db
    .select()
    .from(productCertificates)
    .where(and(inArray(productCertificates.product, ids), eq(productCertificates.superseded, false)));
  const history = await db.select().from(certificateRequests).where(inArray(certificateRequests.product, ids));
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>Hồ sơ OCOP</h1>
      <p>Chỉ dùng giấy tờ giả lập. Hạn xử lý 72 giờ.</p>
      <p role="status">{(await searchParams).msg}</p>
      {certs.map((c) => {
        const left = renewal(c.expiresAt);
        return (
          <p key={c.id}>
            {c.certificate} ·{' '}
            {c.revoked
              ? 'Đã thu hồi'
              : left === 0
                ? 'Hết hạn'
                : left
                  ? 'Cần gia hạn trong ' + left + ' ngày'
                  : 'Còn hiệu lực'}
          </p>
        );
      })}
      <form action={submit}>
        <label>
          Sản phẩm
          <select required name="product">
            {rows.map((p) => (
              <option key={p.id} value={p.id}>
                {p.published?.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tên sản phẩm trên giấy
          <input required name="title" />
        </label>
        <label>
          Chủ thể đứng tên
          <input required name="holder" />
        </label>
        <label>
          Số chứng nhận
          <input required name="certificate" />
        </label>
        <label>
          Hạng sao
          <select name="stars">
            {[3, 4, 5].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Ngày bắt đầu
          <input type="date" name="startsAt" required />
        </label>
        <label>
          Hiệu lực đến
          <input type="date" name="expiresAt" required />
        </label>
        <label>
          Ảnh riêng tư JPEG hoặc PNG, tối đa 500 KB
          <input name="proof" type="file" accept="image/png,image/jpeg" required />
        </label>
        <button>Nộp hồ sơ hoặc gia hạn</button>
      </form>
      {history.map((r) => (
        <p key={r.id}>
          {r.details.title} ·{' '}
          {r.state === 'pending' ? 'Chờ duyệt' : r.state === 'approved' ? 'Đã duyệt' : 'Từ chối'} · {r.reason}
        </p>
      ))}
    </main>
  );
}
