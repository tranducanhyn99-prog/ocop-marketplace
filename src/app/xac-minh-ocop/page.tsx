import Link from 'next/link';
import { redirect } from 'next/navigation';
import { desc, eq, isNotNull } from 'drizzle-orm';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { updateOcop } from '../../server/ocop';
import { productCertificates, products } from '../../server/schema';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function moderator() {
  const current = await workspace();
  if (!current) redirect('/tai-khoan?next=/xac-minh-ocop');
  if (!canAccess(current.active, { action:'moderation:review', target:{ kind:'platform' } })) redirect('/khong-gian');
  return current;
}
async function submit(form: FormData) {
  'use server';
  const ctx = await moderator();
  let msg = 'Đã cập nhật chứng nhận.';
  try { await updateOcop(database(),ctx.active,ctx.user.id,Object.fromEntries([...form].map(([key,value]) => [key,String(value)]))); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/xac-minh-ocop?' + new URLSearchParams({ msg }));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await moderator();
  const { msg } = await searchParams;
  const [published, entries] = await Promise.all([
    database().select({ id:products.id, content:products.published }).from(products).where(isNotNull(products.published)),
    database().select({ cert:productCertificates, content:products.published }).from(productCertificates)
      .innerJoin(products, eq(products.id, productCertificates.product)).orderBy(desc(productCertificates.startsAt)),
  ]);
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Xác minh OCOP</h1>
    <p>Môi trường P0: chỉ nhập tham chiếu và căn cứ chứng nhận giả lập đã đối chiếu với sản phẩm; không nhập giấy tờ thật.</p>
    {msg && <p role="status">{msg}</p>}
    <form action={submit}><label>Sản phẩm<select name="product" required><option value="">Chọn sản phẩm</option>{published.map((p) => <option key={p.id} value={p.id}>{p.content?.name}</option>)}</select></label>
      <label>Số chứng nhận<input name="certificate" required maxLength={100}/></label>
      <label>Hạng sao<select name="stars">{[3,4,5].map((stars) => <option key={stars}>{stars}</option>)}</select></label>
      <label>Ngày bắt đầu<input name="startsAt" type="date" required/></label><label>Hiệu lực đến ngày<input name="expiresAt" type="date" required/></label>
      <label>Căn cứ xác minh<input name="reason" required maxLength={500}/></label><button name="action" value="verify">Lưu xác minh</button></form>
    <h2>Lịch sử chứng nhận</h2>{entries.map(({ cert, content }) => <article key={cert.id} aria-label={cert.certificate}>
      <p>{content?.name} · {cert.certificate} · {cert.stars} sao{cert.revoked ? ' · Đã thu hồi' : ''}</p>
      {!cert.revoked && <form action={submit}><input type="hidden" name="product" value={cert.product}/><input type="hidden" name="certificate" value={cert.certificate}/>
        <label>Lý do thu hồi<input name="reason" required maxLength={500}/></label><button name="action" value="revoke">Thu hồi chứng nhận</button></form>}
    </article>)}
  </main>;
}
