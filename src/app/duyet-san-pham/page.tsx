import { after } from 'next/server';
import { syncProduct } from '../../server/sync-product';
import {restricted} from '../../server/publishing-policy';
import { CatalogPhoto } from '../catalog-photo';
import Link from 'next/link';
import { and, eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { duplicateCandidates, reviewDuplicate } from '../../server/product-duplicates';
import { decide } from '../../server/revisions';
import { products, productSkus } from '../../server/schema';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function moderator() {
  const current = await workspace();
  if (!current) redirect('/tai-khoan?next=/duyet-san-pham');
  if (!canAccess(current.active, { action: 'moderation:review', target: { kind: 'platform' } })) redirect('/khong-gian');
  return current;
}

async function publish(form: FormData) {
  'use server';
  const current = await moderator();
  try {
    const id = String(form.get('id') ?? '');
    const decision = form.get('decision');
    if (decision === 'same' || decision === 'different') await reviewDuplicate(database(), current.active, current.user.id, id, String(form.get('other') ?? ''), decision === 'same', String(form.get('reason') ?? ''));
    else await decide(database(),current.active,current.user.id,id,String(decision||'approve'),String(form.get('reason')??''));
    if ((!decision || decision==='approve') && process.env.IMAGE_STORAGE==='cloudinary') {
      after(async()=>{
        if (!await syncProduct(database(),id).catch(()=>false)) console.warn('Chưa đồng bộ ảnh. Đang dùng ảnh cục bộ.');
      });
    }
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    redirect('/duyet-san-pham?' + new URLSearchParams({ failed: error.message }));
  }
  redirect('/duyet-san-pham');
}

export default async function Page({ searchParams }: { searchParams: Promise<{ failed?: string }> }) {
  await moderator();
  const rows = await database().select({ product: products, sku: productSkus }).from(products)
    .innerJoin(productSkus, eq(products.id, productSkus.product)).where(and(eq(products.confirmed, true), eq(products.reviewState,'pending')));
  const pending = await Promise.all([...new Map(rows.map(({ product }) => [product.id, product])).values()]
    .map(async (product) => ({ product,flags:await restricted(database(),product.draft), candidates: await duplicateCandidates(database(), {...product,published:null}) })));
  const { failed } = await searchParams;
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Duyệt sản phẩm</h1>
    {failed && <p role="alert">{failed}</p>}
    {!rows.length && <p>Không có sản phẩm chờ duyệt.</p>}
    {pending.map(({ product, flags,candidates }) => <article key={product.id} aria-label={product.draft.name}>
      <h2>{product.draft.name}</h2>{product.draft.photo && <CatalogPhoto id={product.id} draft photo={product.draft.photo} alt={product.draft.name} width={144} height={144}/>}{flags.map(f=><p key={f.id}>Cần rà soát · {f.value}</p>)}<p>{new Date().getTime()-product.submittedAt.getTime()>86400000?'Quá hạn duyệt 24 giờ':'Chờ duyệt'} · {product.submittedAt.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
      <form action={publish}><input type="hidden" name="id" value={product.id}/><label>Lý do xử lý<input name="reason" required maxLength={500}/></label><button name="decision" value="more">Yêu cầu bổ sung</button><button name="decision" value="reject">Từ chối</button></form><p>{Object.values(product.draft).filter(Boolean).join(' · ')}</p>
      <ul>{rows.filter((row) => row.product.id === product.id).map(({ sku }) => <li key={sku.id}>{sku.photo && <CatalogPhoto id={product.id} draft photo={sku.photo} alt={'Ảnh '+sku.code} width={72} height={72}/>} {sku.code} · {sku.package} · {sku.grams} g · {sku.price.toLocaleString('vi-VN')} đ</li>)}</ul>
      {candidates.map(({ item, equivalent }) => <form action={publish} key={item.id} aria-label={`Phân xử ${item.draft.name}`}>
        <input name="id" type="hidden" value={product.id}/><input name="other" type="hidden" value={item.id}/>
        <p>Nghi trùng: {item.draft.name} · {equivalent === undefined ? 'Chờ phân xử' : equivalent ? 'Đã xác nhận trùng' : 'Sản phẩm khác'}</p>
        <label>Lý do phân xử<input name="reason" required maxLength={500}/></label>
        <button name="decision" value="same">Xác nhận bán trùng</button><button name="decision" value="different">Xác nhận sản phẩm khác</button>
      </form>)}
      <form action={publish}><input name="id" type="hidden" value={product.id}/><button>Công bố sản phẩm</button></form>
    </article>)}
  </main>;
}
