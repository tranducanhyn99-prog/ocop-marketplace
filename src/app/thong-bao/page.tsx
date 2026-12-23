import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { workspace } from '../../server/session';
import { reserveNotice, releaseNotice } from '../../server/notice-reservations';
import { inbox, markRead } from '../../server/operations';
import { fields, history, keys, saveSettings, settings, type Rules } from '../../server/settings';
import '../tai-khoan/style.css';

async function handleWork(form:FormData) {
  'use server';
  const ctx=await workspace();
  if(!ctx) redirect('/tai-khoan?next=/thong-bao');
  const {role,scope}=ctx.active;
  const key=form.get('workKey');
  const action=form.get('action');
  if(scope.kind!=='platform' || (role!=='Moderator' && role!=='SupportStaff' && role!=='Admin') ||
    typeof key!=='string' || (action!=='claim' && action!=='release')) redirect('/thong-bao?work=conflict');
  const change=action==='claim'?reserveNotice:releaseNotice;
  const ok=await change(database(),key,ctx.user.id,role);
  redirect('/thong-bao?work='+(!ok?'conflict':action==='claim'?'claimed':'released'));
}

async function update(form:FormData) {
  'use server';
  const ctx=await workspace();
  if(!ctx) redirect('/tai-khoan');
  try {
    if(form.has('notice')) {
      await markRead(database(),ctx.active,ctx.user.id,String(form.get('notice')));
    } else {
      const rules=Object.fromEntries(keys.map(k=>[k,form.get(k)?Number(form.get(k)):NaN])) as Rules;
      await saveSettings(database(),ctx.active,ctx.user.id,rules,String(form.get('reason')??''),String(form.get('version')));
    }
  } catch {
    redirect('/thong-bao?error=1');
  }
  redirect('/thong-bao?ok=1');
}

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const ctx=await workspace();
  if(!ctx) redirect('/tai-khoan?next=/thong-bao');
  const q=await searchParams;
  const notices=await inbox(database(),ctx.active,ctx.user.id);
  const groups={topic:'Nghiệp vụ',priority:'Ưu tiên',team:'Bộ phận'};
  const filters=Object.keys(groups) as (keyof typeof groups)[];
  const people=new Map(notices.flatMap(n=>n.people.map(p=>[p.id,p.label] as const)));
  const visible=notices.filter(n=>{
    if(!filters.every(k=>!q[k]||n[k]===q[k]) || (q.read && String(n.read)!==q.read)) return false;
    if(q.person==='none') return !n.people.length;
    if(q.person==='unclaimed') return !!n.queueKey && !n.people.length;
    if(q.person==='claimed') return !!n.queueKey && n.people.length>0;
    return !q.person || n.people.some(p=>p.id===q.person);
  });
  const rules=ctx.active.role==='SuperAdmin'?await settings(database()):null;
  return <main className="account">
    <Link href="/khong-gian">Không gian làm việc</Link>
    <h1>Thông báo</h1>
    {q.work==='conflict' && <p role="alert">Không thể cập nhật. Kiểm tra người đang nhận việc và quyền xử lý của bạn.</p>}
    {q.work==='claimed' && <p role="status">Bạn đã nhận việc.</p>}
    {q.work==='released' && <p role="status">Đã trả việc về hàng đợi chung.</p>}
    {q.error && <p role="alert">Không thể lưu. Kiểm tra quyền, phiên bản và hạn xác nhận trước hạn bàn giao.</p>}
    {q.ok && <p role="status">Đã lưu thay đổi.</p>}
    <form>{filters.map(k=><label key={k}>{groups[k]}<select name={k} defaultValue={q[k]}>
      <option value="">Tất cả</option>{[...new Set(notices.map(n=>n[k]))].map(v=><option key={v}>{v}</option>)}
    </select></label>)}
    <label>Người phụ trách<select name="person" defaultValue={q.person}>
      <option value="">Tất cả</option><option value="none">Chưa có phân công cá nhân</option>
      {notices.some(n=>n.queueKey) && <optgroup label="Hàng đợi sàn">
        <option value="unclaimed">Chưa có người nhận</option>
        <option value="claimed">Đã có người nhận</option>
      </optgroup>}
      {[...people].map(([id,label])=><option key={id} value={id}>{label}</option>)}
    </select></label>
    <label>Trạng thái<select name="read" defaultValue={q.read}><option value="">Tất cả</option>
      <option value="false">Chưa đọc</option><option value="true">Đã đọc</option></select></label>
    <button>Lọc thông báo</button></form>
    {!visible.length && <p>Không có thông báo phù hợp.</p>}
    {visible.map(n=><article key={n.key}>
      <p>{n.topic} · {n.team} · Ưu tiên {n.priority} · {n.read?'Đã đọc':'Chưa đọc'}</p>
      {n.queueKey ? <p>{n.people.length?'Đã nhận · '+n.people[0].label:'Chưa có người nhận'}</p> :
        n.people.length>0 && <p>Phụ trách theo gian hàng · {n.people.map(p=>p.label).join(', ')}</p>}
      <Link href={n.href}>{n.message}</Link>
      {n.queueKey && n.canHandle && (!n.people.length || n.people[0].id===ctx.user.id) &&
        <form action={handleWork}>
          <input type="hidden" name="workKey" value={n.queueKey}/>
          <button name="action" value={n.people.length?'release':'claim'}>{n.people.length?'Trả việc':'Nhận việc'}</button>
        </form>}
      {!n.read && <form action={update}><button name="notice" value={n.key}>Đánh dấu đã đọc</button></form>}
    </article>)}
    {rules && <section><h2>Cấu hình vận hành</h2>
      <form action={update}>
        <input type="hidden" name="version" value={JSON.stringify(rules)}/>
        {keys.map(k=><label key={k}>{fields[k][0]}<input name={k} type="number" required
          defaultValue={rules[k]} min={fields[k][2]} max={fields[k][3]}/></label>)}
        <label>Lý do thay đổi<input name="reason" required maxLength={500}/></label>
        <button>Lưu cấu hình</button>
      </form>
      <h2>Lịch sử cấu hình</h2>
      {(await history(database())).map(row=><details key={row.id}>
        <summary>{row.at.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {row.reason}</summary>
        <p>{row.actor}</p>
        {keys.map(k=>{
          const old=JSON.parse(row.before)[k], next=JSON.parse(row.after)[k];
          return old!==next && <p key={k}>{fields[k][0]} · {old} → {next}</p>;
        })}
      </details>)}
    </section>}
  </main>;
}
