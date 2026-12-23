import Link from 'next/link';
import { redirect } from 'next/navigation';
import { completeRefund, financeRefunds, queueLateRefund } from '../../server/after-sales';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { listPaymentReviews } from '../../server/checkout';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function finance() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/tra-soat');
  const target = ctx.active.scope;
  if (target.kind !== 'shop' || !canAccess(ctx.active,{action:'settlement:manage',target})) redirect('/khong-gian');
  return {shop:target.id,actor:ctx.user.id};
}
async function update(form:FormData) {
  'use server';
  const {shop,actor} = await finance();
  let msg = 'Đã cập nhật khoản hoàn mô phỏng.';
  try {
    const id = String(form.get('id'));
    if (form.get('action') === 'queue') await queueLateRefund(database(),shop,id);
    else if (form.get('action') === 'complete') await completeRefund(database(),shop,id,actor,String(form.get('codReference') ?? ''));
    else throw new Invalid();
  } catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/tra-soat?' + new URLSearchParams({msg}));
}
export default async function Page({searchParams}:{searchParams:Promise<{msg?:string}>}) {
  const {shop} = await finance();
  const [{msg},rows,refunds] = await Promise.all([searchParams,listPaymentReviews(database(),shop),financeRefunds(database(),shop)]);
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Thanh toán cần tra soát</h1>
    <p>Giao dịch mẫu đã ghi nhận nhưng đơn không thể tiếp tục. Chưa hoàn tiền tự động.</p>
    {msg && <p role="status">{msg}</p>}{!rows.length && <p>Không có khoản cần tra soát.</p>}
    <ul>{rows.map(r => <li key={r.id}>Đơn {r.id} · Giao dịch {r.payment} · {r.reviewAmount.toLocaleString('vi-VN')} đ · {r.receivedAt?.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}
      {!refunds.some(x => x.refund.order === r.id && x.refund.key === 'late') && <form action={update}><input type="hidden" name="id" value={r.id}/><button name="action" value="queue">Lập khoản hoàn sau tra soát</button></form>}</li>)}</ul>
    <h2>Hoàn tiền mô phỏng</h2><ul>{refunds.map(({refund:r}) => <li key={r.id}>Đơn {r.order} · Tiền hàng {r.goods.toLocaleString('vi-VN')} đ · Phí giao {r.shipping.toLocaleString('vi-VN')} đ · {r.reason} · {r.status}
      {r.status === 'pending' && <form action={update}><input type="hidden" name="id" value={r.id}/>{r.method === 'cod' && <label>Tham chiếu nhận hoàn COD đã xác minh (DEMO-…)<input name="codReference" required maxLength={45}/></label>}
        <button name="action" value="complete">Ghi nhận hoàn mô phỏng</button></form>}</li>)}</ul>
  </main>;
}
