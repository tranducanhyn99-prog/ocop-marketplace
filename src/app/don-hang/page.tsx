import {rate} from '../../server/ratings';
import {ratings,shippedLots} from '../../server/schema';
import {eq} from 'drizzle-orm';
async function ReviewForms({id,lines:items}:{id:string;lines:{sku:string;name:string;code:string}[]}){
 const db=database();
 const rows=await db.select().from(ratings).where(eq(ratings.order,id));
 const lines=await db.selectDistinct({sku:shippedLots.sku}).from(shippedLots).where(eq(shippedLots.order,id));
 return lines.map(({sku})=>{
 const old=rows.find(r=>r.sku===sku);
 if(old&&(old.hidden||old.edited||Date.now()- +old.created>604800000))return <p key={sku}>Đã đánh giá · {old.stars} sao</p>;
 return <form key={sku} action={update}>
 <input type="hidden" name="id" value={id}/><input type="hidden" name="sku" value={sku}/>
 <strong>{items.find(i=>i.sku===sku)?.name} · {items.find(i=>i.sku===sku)?.code}</strong><label>Điểm từ 1 đến 5<input type="number" name="stars" min={1} max={5} defaultValue={old?.stars} required/></label>
 <label>Nhận xét công khai<input name="body" required defaultValue={old?.body} maxLength={1000}/></label>
 <label>Tối đa 5 ảnh chờ duyệt, 500 KB mỗi ảnh<input type="file" multiple name="photos" accept="image/jpeg,image/png"/></label>
 <button name="action" value={old?'edit':'rate'}>{old?'Sửa một lần trong 7 ngày':'Gửi đánh giá'}</button></form>;
 });
}
import { demoRecipient, transferReference } from '../../server/vietqr';
import {Repurchase} from '../dat-hang/cart';
import {timeline} from '../../server/dispatch';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { cancelOrder, caseFeed, changeOrderAddress, confirmReceived, openCase, replyToOcopReview, returnableQuantities } from '../../server/after-sales';
import { listAddresses } from '../../server/customer';
import { provinces } from '../../server/provinces';
import { database, Invalid } from '../../server/account';
import { listCheckouts, receiveDemoPayment } from '../../server/checkout';
import { VNPAY_SANDBOX_METHOD } from '../../server/vnpay-sandbox';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

const vnd = (amount:number) => `${amount.toLocaleString('vi-VN')} đ`;
const status:Record<string,string> = {returning:'Đang chuyển hoàn',returned:'Đã hoàn kiện',held_cod:'COD chưa thu · chờ xác nhận',held_online:'Chờ thanh toán trực tuyến',allocated:'Đã phân bổ hàng',expired:'Đã hết hạn hoặc không thể giao',cancelled:'Đã hủy',shipped:'Đã bàn giao',delivered:'Đã giao đủ',completed:'Đã hoàn thành'};
async function customer() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/don-hang');
  if (ctx.active.role !== 'Customer') redirect('/khong-gian');
  return ctx.user;
}
async function demo(form:FormData) {
  'use server';
  const user = await customer();
  let msg = 'Đã xử lý giao dịch thử nghiệm.';
  try { await receiveDemoPayment(database(),user.id,String(form.get('id')),String(form.get('reference')),Number(form.get('amount'))); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/don-hang?' + new URLSearchParams({msg}));
}

async function update(form:FormData) {
  'use server';
  const user = await customer();
  const db = database(), id = String(form.get('id'));
  let msg = 'Đã cập nhật đơn.';
  try {
    switch (form.get('action')) {
      case 'rate':case 'edit':
 await rate(db,user.id,id,String(form.get('sku')),Number(form.get('stars')),String(form.get('body')??''),form.getAll('photos').filter((f):f is File=>f instanceof File&&f.size>0),form.get('action')==='edit');break;
 case 'received': await confirmReceived(db,user.id,id); break;
      case 'cancel': await cancelOrder(db,user.id,id); break;
      case 'address': {
        const total = form.get('total');
        const result = await changeOrderAddress(db,user.id,id,String(form.get('address')),undefined,total ? Number(total) : undefined);
        if (!result.ok) msg = `Tổng mới ${vnd(result.total)}. Nhập số ${result.total} vào ô chấp nhận tổng mới rồi gửi lại nếu đồng ý.`;
        break;
      }
      case 'ocop-continue': await replyToOcopReview(db,user.id,id,true); break;
      case 'ocop-cancel': await replyToOcopReview(db,user.id,id,false); break;
      case 'complaint': {
        const file = form.get('evidence');
        await openCase(db,user.id,id,String(form.get('sku')),Number(form.get('quantity')),String(form.get('reason') ?? ''),form.get('safety') === 'on',file instanceof File ? file : undefined);
        break;
      }
      default: throw new Invalid();
    }
  } catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/don-hang?' + new URLSearchParams({msg}));
}

export default async function Page({searchParams}:{searchParams:Promise<{msg?:string}>}) {
  const user = await customer();
  const db = database();
  const [list,{msg},addresses,caseRows] = await Promise.all([listCheckouts(db,user.id),searchParams,listAddresses(db,user.id),caseFeed(db,{owner:user.id})]);
  const partial = new Map(await Promise.all(list.flatMap(b => b.orders).filter(o => ['returning','returned'].includes(o.status))
    .map(async o => [o.id, await returnableQuantities(db,o)] as const)));
  return <main className="account"><Link href="/dat-hang">Quay lại giỏ</Link><h1>Đơn của tôi</h1>{msg && <p role="status">{msg}</p>}
    {!list.length && <p>Chưa có đơn đã đặt.</p>}
    {list.map(b => <section key={b.id}><h2>Lần đặt {b.id.slice(0,8)}</h2>
      {b.orders.map(async o => <article key={o.id}><h3>Đơn {o.id}</h3><p>{status[o.status]} · {vnd(o.total)} · {o.snapshot.address}</p>
        <p>Giao dự kiến {new Date(o.snapshot.eta).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
        <ul>{o.snapshot.lines.map(l => <li key={l.sku}>{l.name} · {l.code} × {l.quantity} · {vnd(l.unitPrice)}{l.ocop && ` · OCOP ${l.ocop.stars} sao khi đặt`}</li>)}</ul>
        {o.snapshot.method==='cod'?<p>{o.captured?'Đã thu COD':o.status==='cancelled'?'Đã hủy · Không thu COD':['returning','returned'].includes(o.status)?'Không thu COD':'COD cần thu'} · {vnd(['cancelled','returning','returned'].includes(o.status)?0:o.total)}</p>:<p>{o.snapshot.method==='vietqr'?'VietQR':'VNPAY'} mô phỏng · Tham chiếu {o.payment}</p>}
        <p>Tiền hàng {vnd(o.snapshot.goods)} · Phí giao {vnd(o.snapshot.fee)} · Đã thu {vnd(o.captured)}</p>
        <ol>{(await timeline(db,o.id)).map(e=><li key={e.id}>{e.at.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {e.message}</li>)}</ol>
 {['completed','delivered'].includes(o.status)&&<ReviewForms id={o.id} lines={o.snapshot.lines}/>}
 {['completed','delivered'].includes(o.status)&&<Repurchase owner={user.id} lines={o.snapshot.lines.map(({sku,quantity,name})=>({sku,quantity,name}))}/>}
 {o.tracking && <p>Vận đơn {o.tracking}</p>}
        {['held_online','held_cod','allocated'].includes(o.status) && <form action={update}><input type="hidden" name="id" value={o.id}/><button name="action" value="cancel">Hủy riêng đơn này</button></form>}
        {!o.sellerConfirmedAt && ['held_online','held_cod','allocated'].includes(o.status) && <form action={update}><input type="hidden" name="id" value={o.id}/>
          <label>Địa chỉ mới<select name="address" required>{addresses.filter(a=>a.province).map(a => <option key={a.id} value={a.id}>{a.address} · {provinces[a.province!]}</option>)}</select></label>
          {o.snapshot.method === 'cod' && <label>Chấp nhận tổng mới (đồng, nếu đổi phí)<input name="total" type="number" min={0}/></label>}
          <button name="action" value="address">Kiểm tra và đổi địa chỉ</button></form>}
        {o.ocopStage && <p>Thông báo OCOP: {({waiting:'Đang chờ bạn xác nhận lại',reminder:'Nhắc xác nhận lại',support:'CSKH cần hỗ trợ',accepted:'Đã xác nhận tiếp tục',admin:'Tạm dừng để quản trị kiểm tra',shipping_notice:'Chứng nhận hết hạn; đơn đang vận chuyển'} as Record<string,string>)[o.ocopStage]}</p>}
        {['waiting','reminder','support'].includes(o.ocopStage ?? '') && ['held_online','held_cod','allocated'].includes(o.status) && <form action={update}><input type="hidden" name="id" value={o.id}/><button name="action" value="ocop-continue">Tiếp tục nếu còn giao được</button><button name="action" value="ocop-cancel">Hủy do OCOP</button></form>}
        {o.status === 'delivered' && <form action={update}><input type="hidden" name="id" value={o.id}/><button name="action" value="received">Đã nhận đủ hàng</button></form>}
        {(['delivered','completed'].includes(o.status) || !!partial.get(o.id)?.size) && <form action={update}><input type="hidden" name="id" value={o.id}/>
          <label>Mặt hàng đổi trả<select name="sku" required>{o.snapshot.lines.filter(l => !partial.has(o.id) || partial.get(o.id)?.has(l.sku)).map(l => <option key={l.sku} value={l.sku}>{l.name} · {l.code}</option>)}</select></label>
          <label>Số lượng đổi trả<input name="quantity" type="number" min={1} required/></label><label>Lý do đổi trả<input name="reason" maxLength={500} required/></label>
          <label>Bằng chứng riêng (PNG/JPEG, tối đa 500 KB)<input name="evidence" type="file" accept="image/png,image/jpeg"/></label>
          <label><input name="safety" type="checkbox"/> Phản ánh an toàn</label><button name="action" value="complaint">Gửi hồ sơ hậu mãi</button></form>}
        {caseRows.filter(c => c.order.id === o.id).map(({entry}) => <p key={entry.id}>{entry.kind === 'recall' ? 'Thông báo thu hồi theo lô' : entry.kind === 'short' ? 'Tra soát giao thiếu' : 'Hồ sơ hậu mãi'}: {entry.quantity} đơn vị · {entry.reason} · {entry.status} {entry.evidence && <Link href={`/hau-mai/${entry.id}/bang-chung`}>Tải bằng chứng riêng</Link>}</p>)}
        {b.refunds?.filter(r => r.order === o.id).map(r => <p key={r.id}>Hoàn tiền: {vnd(r.goods + r.shipping)} · {r.status === 'completed' ? 'Đã hoàn mô phỏng' : 'Chờ hoàn mô phỏng'}</p>)}
        {o.reviewAmount > 0 && <p>Đang tra soát phần tiền thu không thể tiếp tục xử lý: {vnd(o.reviewAmount)}</p>}
      </article>)}
      {b.payments.map(p => <article key={p.id}><h3>{p.method === 'vietqr' ? 'VietQR mô phỏng' : p.method === VNPAY_SANDBOX_METHOD ? 'VNPAY Sandbox' : 'Trình mô phỏng VNPAY'} · {vnd(p.amount)}</h3>
        <p>Mã tham chiếu: {p.id} · Hạn: {p.expiresAt.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
        {p.receivedAt ? <p>Đã ghi nhận giao dịch thử nghiệm.</p> :
        p.method==='vietqr' && (p.expiresAt <= new Date() || !b.orders.some(o=>o.payment===p.id && o.status==='held_online'))
          ? <p>VietQR đã hết hạn hoặc đơn không còn chờ thanh toán.</p> : p.method === VNPAY_SANDBOX_METHOD ?
          (p.expiresAt > new Date() ? <a href={`/api/checkout/vnpay/${p.id}/start`}>Thanh toán qua VNPAY Sandbox</a> : <p>Phiên VNPAY Sandbox đã hết hạn.</p>) : <>
          <p>Chỉ dùng dữ liệu thử nghiệm. Mã QR không phải lệnh chuyển khoản ngân hàng.</p>
          {p.method === 'vietqr' && <>
            <p>Người nhận giả lập · Miền Việt · {demoRecipient()}</p>
            <p>Nội dung chuyển khoản mẫu · <strong>{transferReference(p.id)}</strong></p>
            <Image unoptimized src={`/don-hang/${p.id}/qr`} width={220} height={220} alt="Mã QR thanh toán mô phỏng"/>
          </>}
          <form action={demo}><input type="hidden" name="id" value={p.id}/><label>Mã giao dịch mẫu<input name="reference" defaultValue={p.method === 'vietqr' ? transferReference(p.id) : p.id} required/></label>
            <label>Số tiền mẫu<input name="amount" type="number" min={1} defaultValue={p.amount} required/></label><button>Gửi kết quả thanh toán mẫu</button></form>
        </>}
      </article>)}
    </section>)}
  </main>;
}
