import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid, requireThat } from '../../server/account';
import { caseDecisions, caseFeed, findCase, ocopIncidents, ocopContacts, recordOcopContact, releaseOrderOcopHold, resolveCase, sellerCaseResponse } from '../../server/after-sales';
import { canAccess } from '../../server/authorization';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function agent() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/hau-mai');
  const active = ctx.active, platform = {kind:'platform'} as const;
  const admin = canAccess(active,{action:'dispute:arbitrate',target:platform});
  const support = canAccess(active,{action:'support:resolve',target:platform});
  const scope = active.scope;
  const shop = scope.kind === 'shop' && canAccess(active,{action:'orders:fulfill',target:scope}) ? scope.id : undefined;
  if (!shop && !support && !admin) redirect('/don-hang');
  return {shop,support,admin,active,actor:ctx.user.id};
}
async function releaseOcop(form:FormData) {
  'use server';
  const {active,actor} = await agent();
  const decision = form.get('decision');
  let msg = decision === 'continue_delivery' ? 'Đã cho phép tiếp tục giao đơn đang vận chuyển.' : 'Đã bỏ tạm giữ OCOP cho đơn đã giao.';
  try {
    requireThat(decision === 'continue_delivery' || decision === 'released');
    await releaseOrderOcopHold(database(),active,actor,String(form.get('id')),decision,String(form.get('reason') ?? ''));
  } catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/hau-mai?' + new URLSearchParams({msg}));
}
async function contactOcop(form:FormData) {
  'use server';
  const {active,actor} = await agent();
  let msg = 'Đã ghi nhận liên hệ CSKH.';
  try { await recordOcopContact(database(),active,actor,String(form.get('id')),String(form.get('result') ?? '')); }
  catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/hau-mai?' + new URLSearchParams({msg}));
}
async function update(form:FormData) {
  'use server';
  const {shop,admin,support,active,actor} = await agent();
  const principal = { actor, role:active.role };
  const db = database(), id = String(form.get('id')), reason = String(form.get('reason') ?? '');
  let msg = 'Đã lưu hồ sơ.';
  try {
    if (shop) await sellerCaseResponse(db,shop,id,reason,principal);
    else {
      const row = await findCase(db,id);
      requireThat(row && (admin || (support && row.entry.status === 'support')),'Hồ sơ đang chờ vai trò khác xử lý.');
      const decision = form.get('action');
      requireThat(decision === 'approve' || decision === 'decline' || decision === 'escalate');
      await resolveCase(db,id,decision,reason,Number(form.get('shipping') ?? 0),admin,principal);
    }
  } catch (error) { if (!(error instanceof Invalid)) throw error; msg = error.message; }
  redirect('/hau-mai?' + new URLSearchParams({msg}));
}
const decisionLabels: Record<string, string> = {
  support: 'Người bán đã phản hồi và chuyển CSKH',
  admin: 'Chuyển quản trị viên phân xử',
  approved: 'Duyệt phần được hoàn',
  removed: 'Duyệt loại hàng khỏi đơn và hoàn tiền',
  declined: 'Từ chối yêu cầu',
};
const roleLabels: Record<string, string> = {
  Seller: 'Người bán', OrderStaff: 'Nhân viên đơn hàng', SupportStaff: 'CSKH', Admin: 'Quản trị viên',
};

export default async function Page({searchParams}:{searchParams:Promise<{msg?:string}>}) {
  const {shop,admin,support} = await agent();
  const db = database();
  const [{msg},rows,ocop] = await Promise.all([searchParams,caseFeed(db,shop ? {shop} : null),shop ? [] : ocopIncidents(db)]);
  const contacts = support ? await ocopContacts(db,ocop.map(o=>o.id)) : [];
  const {history:decisions,amounts} = await caseDecisions(db,rows.map(({entry})=>entry.id));
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Hồ sơ hậu mãi và thu hồi</h1>
    {msg && <p role="status">{msg}</p>}
    {(admin || support) && ocop.length > 0 && <section><h2>Đơn OCOP cần theo dõi</h2><ul>{ocop.filter(o => o.stage === 'support' || (admin && o.stage === 'admin') || (support && contacts.some(c=>c.target===`order/${o.id}/ocop-contact`))).map(o => <li key={o.id}>
      Đơn {o.id} · {o.stage === 'admin' ? 'Thu hồi chứng nhận, chuyển quản trị viên' : o.stage === 'support' ? 'Quá 24 giờ, CSKH cần liên hệ' : 'Lịch sử liên hệ CSKH'}
      {support && <>{o.stage === 'support' && <form action={contactOcop}>
        <input type="hidden" name="id" value={o.id}/><label>Kết quả liên hệ<input name="result" maxLength={500} required/></label>
        <button>Ghi nhận liên hệ</button></form>}
        <ol aria-label="Lịch sử liên hệ CSKH">{contacts.filter(c=>c.target===`order/${o.id}/ocop-contact`).map(c=><li key={c.id}>
          <time dateTime={c.at.toISOString()}>{c.at.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</time> · CSKH ({c.actor}) · {c.reason}
        </li>)}</ol></>}
      {admin && o.stage === 'admin' && ['shipped','delivered','completed'].includes(o.status) && <form action={releaseOcop}>
        <input type="hidden" name="id" value={o.id}/>
        <label>Lý do xử lý thu hồi OCOP<input name="reason" maxLength={500} required/></label>
        {o.status === 'shipped' ? <button name="decision" value="continue_delivery">Cho phép tiếp tục giao đơn đang vận chuyển</button>
          : <button name="decision" value="released">Bỏ tạm giữ đơn đã giao (không hoàn tiền)</button>}
      </form>}
    </li>)}</ul></section>}
    {!rows.length && <p>Chưa có hồ sơ.</p>}
    {rows.map(({entry,order}) => {
      const history = decisions.filter(event => event.target === `case/${entry.id}`);
      const amount = amounts.find(row => row.case === entry.id);
      return <article key={entry.id}><h2>Đơn {order.id} · {entry.kind === 'recall' ? 'Thu hồi' : 'Khiếu nại'}</h2>
      <p>{entry.quantity} đơn vị · {entry.reason} · {entry.status}</p>{entry.response && !history.some(event => event.after === 'support') && <p>Phản hồi người bán: {entry.response}</p>}
      {entry.resolution && !history.some(event => event.after === entry.status) && <p>Kết quả: {entry.resolution}</p>}
      {history.length > 0 && <section aria-label="Lịch sử xử lý hồ sơ"><h3>Lịch sử xử lý</h3><ol>
        {history.map(event => <li key={event.id}>
          <time dateTime={event.at.toISOString()}>{event.at.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</time>
          {' · '}{roleLabels[event.role] ?? event.role} ({event.actor}) · {decisionLabels[event.after] ?? event.after} · {event.reason}
          {['approved','removed'].includes(event.after) && ` · ${entry.quantity} đơn vị được duyệt hoàn`}
          {amount && ['approved','removed'].includes(event.after) &&
            ` · Tiền hàng ${amount.goods.toLocaleString('vi-VN')} đ · Phí giao ${amount.shipping.toLocaleString('vi-VN')} đ`}
        </li>)}
      </ol></section>}
      {entry.evidence && <Link href={`/hau-mai/${entry.id}/bang-chung`}>Tải bằng chứng riêng</Link>}
      {((shop && entry.status === 'open') || ((admin || support) && entry.status === 'support') || (admin && entry.status === 'admin')) && <form action={update}>
        <input type="hidden" name="id" value={entry.id}/><label>{shop ? 'Phản hồi' : 'Lý do quyết định'}<input name="reason" maxLength={500} required/></label>
        {shop ? <button>Gửi phản hồi cho CSKH</button> : <><label>Phí giao được hoàn (đồng)<input name="shipping" type="number" min={0} defaultValue={0}/></label>
          <button name="action" value="approve">Duyệt phần được hoàn</button><button name="action" value="decline">Từ chối</button>{support && <button name="action" value="escalate">Chuyển quản trị viên</button>}</>}
      </form>}
    </article>;
    })}
  </main>;
}
