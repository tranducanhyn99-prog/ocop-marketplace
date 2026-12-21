import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { PhoneForm } from './phone-form';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { categories, editAddress, listAddresses, phoneState, requestPhoneCode, verifyPhoneCode } from '../../server/customer';
import { provinces } from '../../server/provinces';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function customer() {
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/dia-chi');
  if (!canAccess(context.active, { action: 'address:manage', target: { kind: 'self', id: context.user.id } })) redirect('/khong-gian');
  return context.user.id;
}

async function submit(form: FormData) {
  'use server';
  const owner = await customer();
  const value = (name: string) => String(form.get(name) ?? '');
  const action = value('action');
  try {
    if (action === 'verify') {
      if (!await verifyPhoneCode(database(), owner, value('code'))) throw new Invalid('Mã sai, hết hạn hoặc đã dùng.');
    } else {
      await editAddress(database(), owner, { id: value('id'), action, category: value('category'), address: value('address'), province:value('province') });
    }
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    redirect('/dia-chi?msg=' + encodeURIComponent(error.message));
  }
  redirect('/dia-chi?msg=' + encodeURIComponent('Đã cập nhật.'));
}

// Keep the demo code out of URLs, logs and permanent storage.
async function requestCode(_: unknown, form: FormData) {
  'use server';
  const owner = await customer();
  if (process.env.MV_DEMO_OTP !== '1') return { message: 'OTP mô phỏng chưa được bật.' };
  try {
    const code = await requestPhoneCode(database(), owner, String(form.get('phone') ?? ''));
    revalidatePath('/dia-chi');
    return { message: 'Mã OTP mô phỏng: ' + code };
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    return { message: error.message };
  }
}

function ProvinceField({value}:{value?:string|null}) {
  return <label>Tỉnh/thành<select name="province" defaultValue={value ?? ''} required><option value="">Chọn tỉnh/thành</option>
    {Object.entries(provinces).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
  </select></label>;
}

export default async function AddressPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const owner = await customer();
  const [list, phone, query] = await Promise.all([listAddresses(database(), owner), phoneState(database(), owner), searchParams]);
  return <main className="account">
    <Link href="/khong-gian">Không gian làm việc</Link>
    <h1>Địa chỉ và điện thoại</h1>
    {query.msg && <p role="status">{query.msg}</p>}
    <form action={submit} aria-label="Thêm địa chỉ">
      <label>Địa chỉ<input name="address" required maxLength={500}/></label>
      <label>Loại<select name="category">{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <ProvinceField/>
      <button name="action" value="add">Thêm địa chỉ</button>
    </form>
    {list.map((entry) => <form action={submit} key={entry.id} aria-label={entry.address}>
      <input name="id" value={entry.id} type="hidden"/>
      <label>Địa chỉ<input name="address" defaultValue={entry.address} required maxLength={500}/></label>
      <label>Loại<select name="category" defaultValue={entry.category}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
      <ProvinceField value={entry.province}/>
      <button name="action" value="edit">Lưu địa chỉ</button>
      {entry.isDefault ? <strong>Địa chỉ mặc định</strong> : <button name="action" value="default" formNoValidate>Đặt mặc định</button>}
      <button name="action" value="remove" formNoValidate>Xóa địa chỉ</button>
    </form>)}
    <h2>Xác minh điện thoại</h2>
    <p>{phone ? `${phone.phone} · ${phone.verifiedAt ? 'Đã xác minh' : 'Chưa xác minh'}` : 'Chưa có số điện thoại.'}</p>
    {process.env.MV_DEMO_OTP === '1' && <PhoneForm action={requestCode}/>}
    <form action={submit}>
      <label>Mã OTP<input name="code" inputMode="numeric" required maxLength={6}/></label>
      <button name="action" value="verify">Xác minh mã</button>
    </form>
  </main>;
}
