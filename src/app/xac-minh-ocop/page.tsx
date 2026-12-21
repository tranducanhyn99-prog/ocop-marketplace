import {approveLocal,reviewCertificate} from '../../server/certification';
import {certificateRequests} from '../../server/schema';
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
  try { const action=form.get('action'),reason=String(form.get('reason')||'');
    if(action==='local')await approveLocal(database(),ctx.active,ctx.user.id,String(form.get('product')),reason);
    else if(action==='accept'||action==='reject')await reviewCertificate(database(),ctx.active,ctx.user.id,String(form.get('request')),action==='accept',reason);
    else await updateOcop(database(),ctx.active,ctx.user.id,Object.fromEntries([...form].map(([key,value]) => [key,String(value)]))); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/xac-minh-ocop?' + new URLSearchParams({ msg }));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  await moderator();
  const { msg } = await searchParams;
  const pending=await database().select().from(certificateRequests).where(eq(certificateRequests.state,"pending"));
  const [published, entries] = await Promise.all([
    database().select({ id:products.id, content:products.published }).from(products).where(isNotNull(products.published)),
    database().select({ cert:productCertificates, content:products.published }).from(productCertificates)
      .innerJoin(products, eq(products.id, productCertificates.product)).orderBy(desc(productCertificates.startsAt)),
  ]);
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Xác minh OCOP</h1>
    <p>Môi trường P0: chỉ nhập tham chiếu và căn cứ chứng nhận giả lập đã đối chiếu với sản phẩm; không nhập giấy tờ thật.</p>
    {msg && <p role="status">{msg}</p>}
    {pending.map(r=><article key={r.id}><h2>{r.details.title} · {r.details.holder}</h2><p>{r.details.certificate} · {r.details.stars} sao · {r.details.startsAt} – {r.details.expiresAt}</p><p>{new Date().getTime()-r.submitted.getTime()>72*3600000?'Quá hạn 72 giờ':'Hạn duyệt '+new Date(+r.submitted+72*3600000).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p><a href={'/api/minh-chung?id='+r.id}>Xem hồ sơ riêng</a><form action={submit}><input name="request" type="hidden" value={r.id}/><label>Kết quả đối chiếu<input name="reason" required/></label><button name="action" value="accept">Duyệt hồ sơ</button><button name="action" value="reject">Từ chối</button></form></article>)}
    <form action={submit}><label>Sản phẩm<select name="product" required><option value="">Chọn sản phẩm</option>{published.map((p) => <option key={p.id} value={p.id}>{p.content?.name}</option>)}</select></label>
      <label>Số chứng nhận<input name="certificate" required maxLength={100}/></label>
      <label>Hạng sao<select name="stars">{[3,4,5].map((stars) => <option key={stars}>{stars}</option>)}</select></label>
      <label>Ngày bắt đầu<input name="startsAt" type="date" required/></label><label>Hiệu lực đến ngày<input name="expiresAt" type="date" required/></label>
      <label>Căn cứ xác minh<input name="reason" required maxLength={500}/></label><button name="action" value="verify">Lưu xác minh</button></form>
    <h2>Lịch sử chứng nhận</h2>{entries.map(({ cert, content }) => <article key={cert.id} aria-label={cert.certificate}>
      <p>{content?.name} · {cert.certificate} · {cert.stars} sao{cert.revoked ? ' · Đã thu hồi' : ''}</p>
      {!cert.superseded&&!cert.revoked&&+cert.expiresAt<=new Date().getTime()&&<form action={submit}><input type="hidden" name="product" value={cert.product}/><label>Căn cứ duyệt lại<input required name="reason"/></label><button name="action" value="local">Mở bán như hàng địa phương</button></form>}
      {!cert.superseded&&!cert.revoked && <form action={submit}><input type="hidden" name="product" value={cert.product}/><input type="hidden" name="certificate" value={cert.certificate}/>
        <label>Lý do thu hồi<input name="reason" required maxLength={500}/></label><button name="action" value="revoke">Thu hồi chứng nhận</button></form>}
    </article>)}
  </main>;
}
