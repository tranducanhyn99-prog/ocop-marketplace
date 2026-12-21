import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { changeProductCooperation, cooperationOverview } from '../../server/product-cooperation';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function participant() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/lien-ket-san-pham');
  if (!['Producer', 'CooperativeManager'].includes(ctx.active.role)) redirect('/khong-gian');
  return ctx;
}

async function submit(form: FormData) {
  'use server';
  const ctx = await participant();
  const input = Object.fromEntries([...form].map(([key, value]) => [key, String(value)]));
  let msg = 'Đã cập nhật liên kết sản phẩm.';
  try { await changeProductCooperation(database(), ctx.active, input); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/lien-ket-san-pham?' + new URLSearchParams({ msg }));
}

const statuses: Record<string, string> = { pending: 'Chờ xác nhận', active: 'Có hiệu lực', declined: 'Đã từ chối', ended: 'Đã kết thúc' };

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await participant();
  const { actor, eligible, history } = await cooperationOverview(database(), ctx.active);
  const { msg } = await searchParams;
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Liên kết từng sản phẩm với HTX</h1>
    {msg && <p role="status">{msg}</p>}
    <h2>Đề xuất mới</h2>
    {!eligible.length && <p>Chưa có sản phẩm đã xác nhận và tư cách thành viên còn hiệu lực.</p>}
    {eligible.map((row) => <form action={submit} key={row.product + row.cooperative} aria-label={`${row.name.name} · ${row.organization.name}`}>
      <strong>{row.name.name} · {row.organization.name}</strong><input name="product" value={row.product} type="hidden"/><input name="cooperative" value={row.cooperative} type="hidden"/>
      <label>Tham chiếu bằng chứng nguồn gốc<input name="evidence" required maxLength={500}/></label>
      <button name="action" value="propose">Đề xuất liên kết</button>
    </form>)}
    <h2>Lịch sử liên kết</h2>
    {history.map(({ link, title, organization }) => <article key={link.id} aria-label={`Liên kết ${title.name} · ${organization.name}`}>
      <strong>{title.name} · {organization.name} · {statuses[link.status]}</strong>
      <p>Nguồn gốc: {link.originEvidence}</p>
      {link.status === 'pending' && link.sender !== actor.side && <form action={submit}><input name="id" type="hidden" value={link.id}/>
        <button name="action" value="accept">Chấp nhận</button><button name="action" value="decline">Từ chối</button></form>}
      {link.status === 'active' && <form action={submit}><input name="id" type="hidden" value={link.id}/>
        <label>Phương án hàng tồn<input name="stockPlan" required maxLength={500} defaultValue={link.stockPlan ?? ''}/></label>
        <label>Phương án đơn đang thực hiện<input name="orderPlan" required maxLength={500} defaultValue={link.orderPlan ?? ''}/></label>
        <button name="action" value="withdraw">Đề xuất rút sản phẩm</button>
        {link.withdrawalBy && link.withdrawalBy !== actor.side && <button name="action" value="close">Đồng ý kết thúc</button>}
      </form>}
      {link.status === 'ended' && <p>Hàng tồn: {link.stockPlan} · Đơn đang thực hiện: {link.orderPlan}</p>}
    </article>)}
  </main>;
}
