import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { isKind, readReport, reportPeriod, reportPermissions, reportTitles } from '../../server/reports';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

export default async function Page({searchParams}:{searchParams:Promise<{kind?:string;from?:string;to?:string}>}) {
  const ctx=await workspace();
  if (!ctx) redirect('/tai-khoan?next=/bao-cao');
  const {kinds}=reportPermissions(ctx.active);
  if (!kinds.length) redirect('/khong-gian');
  const q=await searchParams, kind=q.kind ?? kinds[0], period=reportPeriod(q.from,q.to);
  const report=period && isKind(kind) ? await readReport(database(),ctx.active,kind,period) : undefined;
  const download=(format:string) => `/api/bao-cao/${kind}?` + new URLSearchParams({from:period!.first,to:period!.last,format});
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Báo cáo Phase 9</h1>
    <form><label>Loại báo cáo<select name="kind" defaultValue={kind}>{kinds.map(k=><option key={k} value={k}>{reportTitles[k]}</option>)}</select></label>
      <label>Từ ngày<input type="date" name="from" defaultValue={period?.first ?? q.from} required/></label><label>Đến hết ngày<input type="date" name="to" defaultValue={period?.last ?? q.to} required/></label><button>Xem báo cáo</button></form>
    {!period && <p role="alert">Chọn kỳ hợp lệ, tối đa 366 ngày.</p>}{period && !report && <p>Báo cáo không thuộc phạm vi của vai trò hoặc gian hàng.</p>}
    {report && <><h2>{report.title}</h2><p>{report.caption}</p><p><Link href={download('xlsx')} prefetch={false}>Tải Excel</Link> · <Link href={download('pdf')} prefetch={false}>Tải PDF</Link></p>
      {!report.rows.length ? <p>Không có dữ liệu trong kỳ.</p> : <div style={{overflowX:'auto'}}><table><thead><tr>{report.headers.map((h,i)=><th scope="col" key={i}>{h}</th>)}</tr></thead><tbody>
        {report.rows.slice(0,100).map((row,i)=><tr key={i}>{row.map((v,j)=><td key={j}>{typeof v==='number'?v.toLocaleString('vi-VN'):v}</td>)}</tr>)}
      </tbody></table></div>}{report.rows.length>100 && <p>Trang xem trước 100 dòng. Tệp tải xuống có toàn bộ báo cáo.</p>}
      {kind==='members' && report.rows.length>0 && <section><h2>Số lượng đã giao theo thành viên và sản phẩm</h2><ul>{report.rows.slice(0,100).map((r,i)=><li key={i}>{r[0]} · {r[1]} <meter aria-label={`Số lượng đã giao ${r[0]} ${r[1]}`} min={0} max={Math.max(1,...report.rows.slice(0,100).map(row=>Number(row[3])))} value={Number(r[3])}/> {r[3]}</li>)}</ul></section>}
    </>}
  </main>;
}
