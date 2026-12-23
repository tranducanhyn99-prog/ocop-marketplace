import Link from 'next/link';
import { redirect } from 'next/navigation';
import { settings } from '../../server/settings';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { recallLot } from '../../server/after-sales';
import { checkoutLotsForWarehouse } from '../../server/checkout';
import { activeLotProducers, stockSkus, updateStock } from '../../server/inventory-lots';
import { listDeliveryRoutes, quoteDelivery } from '../../server/delivery';
import { provinces } from '../../server/provinces';
import { planLots } from '../../server/lot-planning';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function warehouse() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/kho-hang');
  const { scope } = ctx.active;
  if (scope.kind !== 'shop' || !canAccess(ctx.active, { action: 'inventory:manage', target: scope })) redirect('/khong-gian');
  return { ...ctx, shop: scope.id };
}
async function submit(form: FormData) {
  'use server';
  const ctx = await warehouse();
  const input = Object.fromEntries([...form].map(([key, value]) => [key, String(value)]));
  let msg = 'Đã cập nhật kho.';
  try {
    if (input.action === 'recall') { await recallLot(database(),ctx.shop,input.id,input.reason); msg = 'Đã cách ly và lập thông báo thu hồi theo lô.'; }
    else await updateStock(database(), ctx.active, ctx.user.id, input);
  }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/kho-hang?' + new URLSearchParams({ sku: input.sku, msg }));
}

export default async function Page({ searchParams }: { searchParams: Promise<{ sku?: string; msg?: string; eta?: string; quantity?: string; route?: string }> }) {
  const { shop } = await warehouse();
  const q = await searchParams;
  const rules=await settings(database());
  const variants = await stockSkus(database(), shop);
  const selected = variants.find((sku) => sku.id === q.sku) ?? variants[0];
  const [routes,producers] = await Promise.all([listDeliveryRoutes(database(),shop),activeLotProducers(database(),shop)]);
  const [province, service] = (q.route ?? '').split(':');
  const rows = selected ? (await checkoutLotsForWarehouse(database(), selected.id)).map(lot => ({lot})) : [];
  const eta = q.eta ? new Date(q.eta + '+07:00') : new Date();
  const quantity = Number(q.quantity ?? 1);
  const quote = selected && q.route ? await quoteDelivery(database(), shop, selected.id, province, service, quantity, rows.map(({ lot }) => lot)) : undefined;
  const proposal = quote ? (quote.ok ? quote.proposal : undefined) : Number.isSafeInteger(quantity) && quantity > 0 && !Number.isNaN(+eta) ? planLots(rows.map(({ lot }) => lot), quantity, eta) : undefined;
  const now = new Date();
  const nearExpiry = new Set(rows.filter(({ lot }) => {
    const remaining = (lot.expiresAt?.getTime() ?? Infinity) - now.getTime();
    return !lot.isolated && remaining > 0 && remaining <= (selected?.category === 'Nông sản' ? 48 : 168) * 3_600_000;
  }).map(({ lot }) => lot.id));
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Kho theo lô</h1>
    {q.msg && <p role="status">{q.msg}</p>}
    {!selected ? <p>Chưa có SKU đã công bố để nhập kho.</p> : <>
      <form aria-label="Đề xuất FEFO"><label>SKU<select name="sku" defaultValue={selected.id}>{variants.map((sku) => <option key={sku.id} value={sku.id}>{sku.code}</option>)}</select></label>
        <label>Tuyến giao<select name="route" defaultValue={q.route ?? ''}><option value="">Chỉ kiểm tra kho</option>{routes.map((route) => <option key={route.province + route.service} value={`${route.province}:${route.service}`}>{provinces[route.province]} · {route.service === 'express' ? 'Giao nhanh' : 'Tiêu chuẩn'}</option>)}</select></label>
        <label>Giao dự kiến kiểm tra kho (giờ Việt Nam)<input type="datetime-local" name="eta" defaultValue={q.eta}/></label>
        <label>Số lượng đề xuất<input type="number" name="quantity" min="1" defaultValue={q.quantity ?? '1'}/></label><button>Tính đề xuất</button></form>
      {quote && (quote.ok ? <p>Phí giao mô phỏng: {quote.fee.toLocaleString('vi-VN')} đ · Dự kiến {quote.eta.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p> : <p role="alert">{quote.reason}</p>)}
      {proposal && proposal.available < rules.lowStock && <p>Cảnh báo tồn thấp (dưới {rules.lowStock} đơn vị đủ điều kiện).</p>}
      {proposal && <p>Tồn đủ điều kiện: {proposal.available} · Thiếu: {proposal.missing} · Đề xuất: {proposal.proposal.map(({ id, quantity }) => `${rows.find(({ lot }) => lot.id === id)?.lot.code} × ${quantity}`).join(', ') || 'Không có'}</p>}
      <form action={submit} aria-label="Nhập lô"><input type="hidden" name="sku" value={selected.id}/>
        <label>Mã lô<input name="code" required/></label><label>Số lượng<input name="quantity" type="number" min="1" required/></label>
        {producers.length > 0 && <label>Người sản xuất của lô<select name="producer"><option value="">Người sản xuất trên sản phẩm</option>{producers.map(p => <option key={p.id} value={p.id}>{p.id}</option>)}</select></label>}
        <label>Ngày hết hạn<input name="expiry" type="date"/></label><label>Lý do<input name="reason" required/></label>
        <button name="action" value="receive">Nhập lô</button></form>
      {rows.map(({ lot }) => <form key={lot.id} action={submit} aria-label={lot.code}>
        <input name="sku" type="hidden" value={selected.id}/><input name="id" type="hidden" value={lot.id}/>
        <p>{lot.code} · {lot.isolated ? 'Đang cách ly' : 'Có thể xét xuất kho'}</p>
        {nearExpiry.has(lot.id) && <p>Cận hạn · {selected.price.toLocaleString('vi-VN')} đ · hết hạn {lot.expiresAt?.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
        <span>{lot.scans} lượt xem QR</span><Link prefetch={false} href={`/truy-xuat/${lot.id}`}>Trang truy xuất {lot.code}</Link>
        {lot.reserved > 0 && <p>Đang giữ: {lot.reserved - lot.allocated} · Đã phân bổ: {lot.allocated} · Còn khả dụng tại lô: {lot.quantity}</p>}
        <label>Số lượng<input name="quantity" type="number" min="0" defaultValue={lot.physical}/></label><label>Lý do<input name="reason" required/></label>
        <button name="action" value="adjust">Điều chỉnh tồn</button>{!lot.isolated && <button name="action" value="isolate">Cách ly lô</button>} <button name="action" value="recall">Thu hồi theo lô</button>
      </form>)}
    </>}
  </main>;
}
