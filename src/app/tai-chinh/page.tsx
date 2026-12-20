import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { orderFinance, settlementDetails, settlementHistory } from '../../server/finance';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

const vnd=(amount:number)=>`${amount.toLocaleString('vi-VN')} đ`;
export default async function Page() {
  const ctx=await workspace();
  if (!ctx) redirect('/tai-khoan?next=/tai-chinh');
  const scope=ctx.active.scope;
  if (scope.kind!=='shop' || !canAccess(ctx.active,{action:'revenue:read',target:scope})) redirect('/khong-gian');
  const db=database();
  const [rows,history,details]=await Promise.all([orderFinance(db,scope.id),settlementHistory(db,scope.id),settlementDetails(db,scope.id)]);
  const recorded=new Set(details.map(r=>r.order));
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link> · <Link href="/bao-cao">Xuất báo cáo</Link><h1>Tài chính gian hàng</h1>
    <p>Số liệu P0 mô phỏng. Tiền hàng thực bán và hoa hồng không gồm phí giao.</p>
    <h2>Doanh thu từng đơn</h2>{!rows.length && <p>Chưa có đơn.</p>}
    {rows.map(r=><article key={r.order.id} aria-label={`Tài chính ${r.order.id}`}><h3>Đơn {r.order.id}</h3>
      <p>Giao nhận: {r.order.status} · Đã thu: {vnd(r.order.captured)} · Hoàn tiền hàng: {vnd(r.goodsReturned)} · Hoàn phí: {vnd(r.shippingReturned)}</p>
      <p>Thực bán: {vnd(r.sold)} · Hoa hồng {r.order.snapshot.commissionBasisPoints/100}%: {vnd(r.commission)} · Phần người bán: {vnd(r.net)}</p>
      <p>{r.readiness}{recorded.has(r.order.id) && ' · Đã có bút toán đối soát'}</p></article>)}
    <h2>Kỳ đối soát thứ Hai</h2>{!history.length && <p>Chưa có kỳ cho gian hàng.</p>}
    {history.map(r=><details key={r.id}><summary>{r.cutoff} · {r.paidAt ? `Đã chi mô phỏng ${vnd(r.paid)}`:'Không phát sinh lệnh chi'} · Chuyển kỳ {vnd(r.carry)}</summary>
      <p>Số dư đầu kỳ {vnd(r.opening)} · Biến động kỳ {vnd(r.net)}</p><ul>{details.filter(x=>x.cutoff===r.cutoff).map(x=><li key={x.id}>{x.order} · {x.refund ? `Điều chỉnh hoàn ${x.refund}`:'Đơn đủ điều kiện'} · {vnd(x.net)}</li>)}</ul></details>)}
  </main>;
}
