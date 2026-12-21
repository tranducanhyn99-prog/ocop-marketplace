import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { confirmSellerOrder, createTracking, deliverOrder, fulfillOrder, sellerOrders } from '../../server/after-sales';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function seller() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/don-ban');
  const target = ctx.active.scope;
  if (target.kind !== 'shop' || !canAccess(ctx.active,{action:'orders:fulfill',target})) redirect('/khong-gian');
  return target.id;
}
async function update(form:FormData) {
  'use server';
  const shop = await seller();
  const [db,id] = [database(),String(form.get('id'))];
  let msg = 'Đã cập nhật đơn.';
  try {
    switch (form.get('action')) {
      case 'confirm': await confirmSellerOrder(db,shop,id); break;
      case 'tracking': await createTracking(db,shop,id); break;
      case 'handover': await fulfillOrder(db,shop,id); break;
      case 'deliver': await deliverOrder(db,shop,id,new Date(),form.get('cod') ? Number(form.get('cod')) : undefined); break;
      default: throw new Invalid();
    }
  } catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/don-ban?' + new URLSearchParams({msg}));
}
export default async function Page({searchParams}:{searchParams:Promise<{msg?:string}>}) {
  const shop = await seller();
  const [{msg},rows] = await Promise.all([searchParams,sellerOrders(database(),shop)]);
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link> · <Link href="/hau-mai">Hồ sơ hậu mãi</Link><h1>Đơn bán</h1>
    <p>Vận chuyển và thu COD là mô phỏng P0.</p>{msg && <p role="status">{msg}</p>}{!rows.length && <p>Không có đơn.</p>}
    {rows.map(order => <form key={order.id} action={update} aria-label={`Đơn ${order.id}`}><h2>Đơn {order.id}</h2>
      <p>{order.status === 'cancelled' ? 'Người mua hoặc hệ thống đã hủy' : order.status} · {order.total.toLocaleString('vi-VN')} đ · {order.snapshot.method}</p>
      {order.ocopStage && <p>OCOP: {order.ocopStage === 'admin' ? 'Tạm dừng để quản trị kiểm tra' : order.ocopStage}</p>}{order.tracking && <p>Vận đơn {order.tracking}</p>}
      <input type="hidden" name="id" value={order.id}/>
      {['held_cod','allocated'].includes(order.status) && !order.sellerConfirmedAt && <button name="action" value="confirm">Xác nhận đơn</button>}
      {order.status === 'allocated' && order.sellerConfirmedAt && <>{!order.tracking && <button name="action" value="tracking">Tạo mã vận đơn</button>}<button name="action" value="handover">Xác nhận đã bàn giao</button></>}
      {order.ocopStage !== 'admin' && order.status === 'shipped' && <>{order.snapshot.method === 'cod' && <label>COD đã thu (đồng, để trống nếu chưa xác nhận)<input type="number" name="cod" min={0}/></label>}<button name="action" value="deliver">Xác nhận giao đủ mẫu</button></>}
      {order.ocopStage !== 'admin' && ['delivered','completed'].includes(order.status) && order.deliveredAt && order.snapshot.method === 'cod' && !order.codCapturedAt && <>
        <label>COD đã thu (đồng)<input type="number" name="cod" min={0} required/></label>
        <button name="action" value="deliver">Xác nhận thu COD bổ sung</button>
      </>}
    </form>)}
  </main>;
}
