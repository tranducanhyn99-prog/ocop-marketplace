import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { listDeliveryRoutes, saveDeliveryRoute } from '../../server/delivery';
import { workspace } from '../../server/session';
import { provinces } from '../../server/provinces';
import '../tai-khoan/style.css';

async function seller() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/vung-giao');
  if (ctx.active.scope.kind !== 'shop' || !canAccess(ctx.active, { action: 'shop:manage', target: ctx.active.scope })) redirect('/khong-gian');
  return { active: ctx.active, id: ctx.active.scope.id };
}

async function submit(form: FormData) {
  'use server';
  const { active } = await seller();
  let msg = 'Đã lưu tuyến giao.';
  try { await saveDeliveryRoute(database(), active, Object.fromEntries([...form].map(([k,v]) => [k, String(v)]))); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/vung-giao?' + new URLSearchParams({ msg }));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { id } = await seller();
  const routes = await listDeliveryRoutes(database(), id);
  const { msg } = await searchParams;
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Vùng giao mô phỏng</h1>
    {msg && <p role="status">{msg}</p>}
    <form action={submit}>
      <label>Điểm lấy hàng<input required name="pickup" maxLength={250} defaultValue={routes[0]?.pickup||'Kho chính (giả lập)'}/></label>
      <label>Phụ phí hàng tươi (đồng)<input name="freshFee" min={0} type="number" defaultValue={0}/></label>
      <label>Phụ phí hàng dễ vỡ (đồng)<input name="fragileFee" min={0} type="number" defaultValue={0}/></label>
      <label>Tỉnh/thành giao<select name="province">{Object.entries(provinces).map(([code, name]) => <option value={code} key={code}>{name}</option>)}</select></label>
      <label>Dịch vụ<select name="service"><option value="standard">Tiêu chuẩn</option><option value="express">Giao nhanh</option></select></label>
      <label>Thời gian tuyến (giờ)<input name="hours" type="number" required min="1" max="720"/></label>
      <label>Phí cơ bản (đồng)<input name="baseFee" type="number" required min="0" defaultValue="0"/></label>
      <label>Phí mỗi kg (đồng)<input name="feePerKg" type="number" required min="0" defaultValue="0"/></label>
      <button>Lưu tuyến giao</button>
    </form>
    <ul>{routes.map((route) => <li key={route.province + route.service}>{provinces[route.province]} · {route.service === 'express' ? 'Giao nhanh' : 'Tiêu chuẩn'} · {route.hours} giờ · {route.pickup} · {route.baseFee} đ + {route.feePerKg} đ/kg · Tươi +{route.freshFee} đ · Dễ vỡ +{route.fragileFee} đ</li>)}</ul>
  </main>;
}
