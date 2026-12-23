import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { workspace } from '../../server/session';
import { dashboard, dashboardAllowed, periodFor, ranges } from '../../server/dashboard';
import Refresh from './Refresh';
import '../tai-khoan/style.css';
import './style.css';

const number=(value:number)=>value.toLocaleString('vi-VN',{maximumFractionDigits:2});
const signed=(value:number)=>(value>0?'+':'')+number(value);
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const ctx=await workspace();
  if(!ctx || !dashboardAllowed(ctx.active)) redirect('/khong-gian');
  const q=await searchParams;
  const p=periodFor(q);
  const data=p && await dashboard(database(),ctx.active,p);
  const regions=Object.entries(data?.regions??{});
  const maximum=Math.max(1,...regions.map(([,r])=>r.revenue));
  return <main className="account overview"><Refresh/>
    <Link href="/khong-gian">Không gian làm việc</Link><h1>Tổng quan hoạt động</h1>
    <form><label>Kỳ báo cáo<select name="range" defaultValue={q.range??'recent'}>
      {Object.entries(ranges).map(([k,label])=><option key={k} value={k}>{label}</option>)}
    </select></label>
    <label>Từ ngày tùy chọn<input type="date" name="from" defaultValue={q.from}/></label>
    <label>Đến ngày tùy chọn<input type="date" name="to" defaultValue={q.to}/></label>
    <button>Áp dụng</button></form>
    {!p||!data?<p role="alert">Chọn khoảng hợp lệ trong 366 ngày.</p>:<>
      {['Admin','Seller','Moderator'].includes(ctx.active.role) && <Link href={'/bao-cao?'+new URLSearchParams({
        kind:ctx.active.role==='Admin'?'overview':ctx.active.role==='Seller'?'orders':'ocop',from:p.first,to:p.last
      })}>Báo cáo cùng kỳ</Link>}
      <p>{p.first} – {p.last} · So với {data.previousPeriod.first} – {data.previousPeriod.last} · Giờ Việt Nam</p>
      <p>Cập nhật mỗi 5 phút. Số dư kho và trạng thái hồ sơ dùng dữ liệu hiện tại. Đăng ký, đăng nhập và lượt quét theo kỳ chỉ tính từ khi có nhật ký.</p>
      {Object.entries(data.current).map(([group,metrics])=><section key={group}>
        <h2>{group}</h2>
        {group==='Đơn hàng' && <>
          {!metrics['Đơn mới'] && <p>Giao thành công · Chưa đủ dữ liệu</p>}
          {metrics['Lượt xem sản phẩm']===0 && <p>Đặt hàng trên lượt xem · Chưa đủ dữ liệu</p>}
          {'Lượt xem sản phẩm' in metrics && <p>Tính theo số đơn mới và lượt mở trang sản phẩm trong kỳ. Một lần đặt có thể tách thành nhiều đơn.</p>}
        </>}
        <dl>{Object.entries(metrics).map(([label,value])=>{
          const before=data.previous[group]?.[label];
          const diff=value-before;
          return <div key={label}><dt>{label}</dt><dd><strong>{number(value)}{group==='Tài chính'?' đ':''}</strong>
            {before!==undefined && <small>Chênh lệch {signed(diff)}{before>0?' ('+signed(diff/before*100)+'%)':''}</small>}</dd></div>;
        })}</dl>
      </section>)}
      {data.top.length>0 && <section><h2>Bán chạy theo số lượng giao</h2><ol>
        {data.top.map((v,i)=><li key={i}>{v.name} · {number(v.quantity)}</li>)}
      </ol></section>}
      {regions.length>0 && <section><h2>Địa phương của người bán</h2>
        <div className="scroll"><table><thead><tr><th>Địa phương</th>{data.current['Tài chính'] && <th>Doanh thu (đ)</th>}<th>Sản lượng</th><th>HTX</th><th>Sản phẩm</th></tr></thead>
          <tbody>{regions.map(([name,r])=><tr key={name}><th>{name}</th>
            {data.current['Tài chính'] && <td><meter aria-label={name} max={maximum} value={r.revenue}/> {number(r.revenue)}</td>}
            <td>{r.units}</td><td>{r.coops}</td><td>{r.products}</td></tr>)}</tbody>
        </table></div></section>}
    </>}
  </main>;
}
