import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { users } from '../../server/schema';
import { selectWorkspace, workspace } from '../../server/session';
import { changeCooperative, phase3Data } from '../../server/cooperative';
import { provinces } from '../../server/provinces';
import '../tai-khoan/style.css';

async function submit(form: FormData) {
  'use server';
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/ho-so-san-xuat');
  const input = Object.fromEntries([...form].map(([key, val]) => [key, String(val)]));
  try {
    if (input.action === 'activate') {
      await database().update(users).set({ producer:true }).where(eq(users.id, context.user.id));
      await selectWorkspace(`Producer:self:${context.user.id}`);
    } else await changeCooperative(database(), context.active, input);
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    redirect('/ho-so-san-xuat?msg=' + encodeURIComponent(error.message));
  }
  redirect('/ho-so-san-xuat?msg=' + encodeURIComponent('Đã cập nhật.'));
}

function Site({ initial }: { initial?: { province: string; address: string } }) {
  return <><label>Tỉnh/thành sản xuất<select name="province" required defaultValue={initial?.province ?? ''}><option value="">Chọn tỉnh/thành</option>{Object.entries(provinces).map(([code,name]) => <option key={code} value={code}>{name}</option>)}</select></label><label>Địa chỉ sản xuất<input name="address" required maxLength={500} defaultValue={initial?.address}/></label></>;
}
const statuses: Record<string,string> = { pending:'Chờ xác nhận', confirmed:'Đã xác nhận', active:'Đang liên kết', declined:'Đã từ chối', ended:'Đã rời HTX', allow:'Đã cho phép', revoke:'Đã rút quyền' };

export default async function Page({ searchParams }: { searchParams: Promise<{ msg?:string }> }) {
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/ho-so-san-xuat');
  const { active, user } = context;
  const { site, coops, rows } = await phase3Data(database(), active);
  const { msg } = await searchParams;
  const producer = active.role === 'Producer';
  const side = producer ? 'producer' : 'cooperative';
  return <main className="account">
    <Link href="/khong-gian">Không gian làm việc</Link><h1>Hồ sơ sản xuất và liên kết HTX</h1>
    {msg && <p role="status">{msg}</p>}
    {!producer && active.role !== 'CooperativeManager' && <form action={submit}><button name="action" value="activate">{user.producer ? 'Chuyển sang Producer' : 'Bật vai trò Producer'}</button></form>}
    {producer && <>
      <p>Mã người sản xuất: <code>{user.id}</code></p>
      <p>{site ? `Nơi sản xuất: ${site.address} · ${provinces[site.province]}` : 'Chưa có nơi sản xuất đã xác nhận.'}</p>
      <form action={submit} aria-label="Nơi sản xuất"><Site initial={site}/><button name="action" value="site">Lưu nơi sản xuất</button></form>
      <form action={submit} aria-label="Quyền và liên kết HTX"><label>HTX<select name="cooperative" required><option value="">Chọn HTX</option>{coops.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <button name="action" value="allow">Cho phép nhập hộ</button><button name="action" value="revoke">Rút quyền nhập hộ</button><button name="action" value="invite">Gửi yêu cầu liên kết</button>
      </form>
    </>}
    {active.role === 'CooperativeManager' && <>
      <form action={submit} aria-label="Nhập hộ"><label>Mã Producer<input name="producer" required/></label><Site/><button name="action" value="draft">Gửi bản nháp</button></form>
      <form action={submit} aria-label="Mời thành viên"><label>Mã Producer<input name="producer" required/></label><button name="action" value="invite">Mời liên kết</button></form>
    </>}
    <h2>Lịch sử hồ sơ và liên kết</h2>
    {rows.map((row) => <form key={row.id} action={submit} aria-label={`Hồ sơ ${row.id}`}>
      <input name="id" type="hidden" value={row.id}/>
      <p>{({consent:'Quyền nhập hộ',draft:'Bản nháp',membership:'Liên kết'} as Record<string,string>)[row.kind]} · {statuses[row.status]} · {producer ? coops.find((c) => c.id === row.cooperative)?.name ?? row.cooperative : row.producer} · {row.changed.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
      {row.address && <p>{row.address} · {provinces[row.province!]}</p>}
      {producer && row.kind === 'draft' && row.status === 'pending' && <button name="action" value="confirm">Xác nhận bản nháp</button>}
      {row.kind === 'membership' && row.status === 'pending' && row.sender !== side && <><button name="action" value="accept">Chấp nhận liên kết</button><button name="action" value="decline">Từ chối liên kết</button></>}
      {row.kind === 'membership' && row.status === 'active' && <button name="action" value="leave">Kết thúc liên kết</button>}
    </form>)}
  </main>;
}
