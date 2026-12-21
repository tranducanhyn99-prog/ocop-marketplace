'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { checkoutPreview } from '../../server/checkout';

type Item = {sku:string; name:string; quantity:number};
const store = 'mv-catalog-cart';
const read = ():Item[] => {
  try { return JSON.parse(localStorage.getItem(store) ?? '[]'); } catch { return []; }
};
const save = (items:Item[]) => localStorage.setItem(store,JSON.stringify(items));
const vnd = (amount:number) => `${amount.toLocaleString('vi-VN')} đ`;

export function AddToCart({sku,name,quantity=1,limit=1000}:{sku:string;name:string;quantity?:number;limit?:number}) {
  const router = useRouter();
  const [saved,setSaved] = useState(false);
  const [notice,setNotice]=useState('');
  function add(buyNow:boolean) {
    const list = read();
    const existing = list.find(x => x.sku === sku);
    if(quantity+(buyNow?0:existing?.quantity??0)>Math.min(limit,1000)){setNotice('Số lượng vượt tồn có thể mua.');return;}
    setNotice('');
    if (!buyNow && !existing && list.length >= 30) { router.push('/dat-hang'); return; }
    if (!buyNow) save(existing ? list.map(x => x.sku === sku ? {...x,quantity:x.quantity + quantity} : x) : [...list,{sku,name,quantity}]);
    if (buyNow) {
      sessionStorage.setItem('mv-buy-now',JSON.stringify({sku,name,quantity}));
      router.push('/dat-hang?mua-ngay=1');
    } else setSaved(true);
  }
  return <><button type="button" onClick={() => add(false)}>Thêm vào giỏ đã công bố</button> <button type="button" onClick={() => add(true)}>Mua ngay</button>{notice&&<p role="alert">{notice}</p>}{saved && <Link href="/dat-hang"> Đã thêm · Xem giỏ</Link>}</>;
}

type Preview = Awaited<ReturnType<typeof checkoutPreview>>;
export function CheckoutCart({addresses,buyNow}:{addresses:{id:string;address:string;province:string}[]; buyNow:boolean}) {
  const [items,setItems] = useState<Item[]>([]);
  const [address,setAddress] = useState(addresses[0]?.id ?? '');
  const province = addresses.find(a=>a.id===address)?.province ?? '';
  const [service,setService] = useState('standard');
  const [preview,setPreview] = useState<Preview>();
  const [key,setKey] = useState('');
  const [common,setCommon] = useState('');
  const [methods,setMethods] = useState<Record<string,string>>({});
  const [msg,setMsg] = useState('');
  const [pending,setPending] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const item = sessionStorage.getItem('mv-buy-now');
      setItems(buyNow ? item ? [JSON.parse(item)] : [] : read());
    });
    return () => cancelAnimationFrame(frame);
  },[buyNow]);
  const router = useRouter();
  const invalidate = () => setPreview(undefined);
  const change = (next:Item[]) => { setItems(next); if (!buyNow) save(next); invalidate(); };
  async function submit(confirm:boolean) {
    setPending(true); setMsg('');
    try {
      const response = await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:confirm ? 'confirm' : 'preview',address,province,service,
        lines:items.map(({sku,quantity}) => ({sku,quantity})),...(confirm ? {accepted:preview?.revision,key, ...(common ? {common} : {methods:Object.fromEntries((preview?.groups ?? []).map(g => [g.key,methods[g.key] ?? 'cod']))})} : {})})});
      const body = await response.json();
      if (response.status === 409) { setPreview(body.preview); setKey(crypto.randomUUID()); setMsg('Giá hoặc điều kiện giao đã thay đổi. Kiểm tra lại rồi xác nhận.'); return; }
      if (!response.ok) { setMsg(body.error ?? 'Chưa xử lý được yêu cầu.'); return; }
      if (!confirm) { setPreview(body); setKey(crypto.randomUUID()); return; }
      if (!buyNow) {
        const ordered = new Set(preview?.groups.flatMap(g => g.lines.map(l => l.sku)));
        save(read().filter(x => !ordered.has(x.sku)));
      } else sessionStorage.removeItem('mv-buy-now');
      router.push('/don-hang');
    } catch { setMsg('Không kết nối được; thử lại cùng yêu cầu.'); }
    finally { setPending(false); }
  }
  return <><p><Link href="/tim-kiem">Tìm đặc sản</Link> · <Link href="/don-hang">Đơn của tôi</Link></p>
    {!items.length && <p>Giỏ chưa có sản phẩm đã công bố.</p>}
    <fieldset disabled={pending}><legend>{buyNow ? 'Sản phẩm mua ngay' : 'Giỏ sản phẩm đã công bố'}</legend>
      {items.map(x => <div key={x.sku}><label>{x.name}<input type="number" min={1} max={1000} value={x.quantity} onChange={e => change(items.map(y => y.sku === x.sku ? {...y,quantity:Math.min(1000,Math.max(1,Math.trunc(Number(e.target.value))))} : y))}/></label>
        <button onClick={() => change(items.filter(y => y.sku !== x.sku))}>Bỏ {x.name}</button></div>)}
      {!addresses.length && <p><Link href="/dia-chi">Thêm địa chỉ nhận và xác minh điện thoại</Link></p>}
      <label>Địa chỉ đã lưu<select value={address} onChange={e => {setAddress(e.target.value); invalidate();}}><option value="">Chọn địa chỉ</option>{addresses.map(a => <option key={a.id} value={a.id}>{a.address}</option>)}</select></label>
      <label>Dịch vụ giao<select value={service} onChange={e => {setService(e.target.value); invalidate();}}><option value="standard">Tiêu chuẩn</option><option value="express">Giao nhanh</option></select></label>
      <button disabled={!items.length || !address || !province} onClick={() => submit(false)}>Xem đơn dự kiến</button>
      {preview && <><h2>Đơn dự kiến</h2>{preview.blocked.map(b => <p key={b.sku}>{items.find(x => x.sku === b.sku)?.name}: {b.reason} Tồn đủ điều kiện: {b.available}. Vẫn giữ trong giỏ.</p>)}
        {preview.groups.length > 0 && <label>Trả chung<select value={common} onChange={e => {setCommon(e.target.value); setKey(crypto.randomUUID());}}><option value="">Chọn riêng từng đơn</option><option value="vietqr">VietQR mô phỏng</option><option value="sandbox">VNPAY mô phỏng</option></select></label>}
        {preview.groups.map((g,i) => <article key={g.key}><h3>Đơn {i+1}</h3><ul>{g.lines.map(l => <li key={l.sku}>{l.name} · {l.code} × {l.quantity} · {vnd(l.unitPrice)}</li>)}</ul>
          <p>Giao dự kiến trong {g.hours} giờ · Phí {vnd(g.fee)} · Tổng {vnd(g.total)}</p>
          {!common && <label>Phương thức đơn {i+1}<select value={methods[g.key] ?? 'cod'} onChange={e => {setMethods({...methods,[g.key]:e.target.value}); setKey(crypto.randomUUID());}}><option value="cod">COD</option><option value="vietqr">VietQR mô phỏng</option><option value="sandbox">VNPAY mô phỏng</option></select></label>}
        </article>)}
        <button disabled={!preview.groups.length} onClick={() => submit(true)}>Xác nhận đặt hàng</button></>}
    </fieldset>{msg && <p role="alert">{msg}</p>}
  </>;
}
