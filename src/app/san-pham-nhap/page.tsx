import {price,revise} from '../../server/revisions';
import {categories} from '../../server/categories';
import { CatalogPhoto } from '../catalog-photo';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { database, Invalid } from '../../server/account';
import { addDraftSku, confirmDraft, saveDraft, seasons } from '../../server/catalog-draft';
import { pauseOwnSales } from '../../server/product-duplicates';
import { products, productSkus } from '../../server/schema';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function submit(form: FormData) {
  'use server';
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/san-pham-nhap');
  try {
    const file = (name:string) => {
      const value = form.get(name);
      return value instanceof File && value.size ? value : undefined;
    };
    const input = Object.fromEntries([...form].map(([key, value]) => [key, String(value)]));
    if(input.action==='revise')await revise(database(),context.active,context.user.id,input,file('productFile'));
    else if(input.action==='price')await price(database(),context.active,context.user.id,input.id,Number(input.price));
    else if (input.action === 'confirm') await confirmDraft(database(), context.active, input.id);
    else if (input.action === 'pause' || input.action === 'resume') await pauseOwnSales(database(), context.active, context.user.id, input.id, input.action === 'pause');
    else if (input.action === 'sku') await addDraftSku(database(), context.active, input.id, input, file('variantFile'));
    else await saveDraft(database(), context.active, context.user.id, input, file('productFile'), file('variantFile'));
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    redirect('/san-pham-nhap?error=' + encodeURIComponent(error.message));
  }
  redirect('/san-pham-nhap');
}

const labels = { name: 'Tên sản phẩm', brand: 'Thương hiệu', tags: 'Thẻ (cách nhau bằng dấu phẩy)', origin: 'Nguồn gốc', storage: 'Bảo quản', ingredients: 'Thành phần', process: 'Quy trình' };
const fields = { code: 'Mã SKU', price: 'Giá (đồng)', package: 'Quy cách', grams: 'Khối lượng (g)' };
function upload(variant=false) {
  return <label>{variant ? 'Tải ảnh biến thể' : 'Tải ảnh sản phẩm'} (JPEG, PNG, WebP · tối đa 1 MB)
    <input type="file" name={variant ? 'variantFile' : 'productFile'} accept="image/jpeg,image/png,image/webp"/>
  </label>;
}
const photos = { hills: 'Vùng nguyên liệu', dau: 'Dâu tây', coffee: 'Cà phê' };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/san-pham-nhap');
  const { active } = context;
  const own = active.role === 'Producer' && active.scope.kind === 'self';
  const seller = (active.role === 'Seller' && active.scope.kind === 'shop') || (active.role === 'CooperativeManager' && active.scope.kind === 'cooperative');
  if ((!own && !seller) || !('id' in active.scope)) redirect('/khong-gian');
  const rows = await database().select({ product: products, sku: productSkus }).from(products)
    .innerJoin(productSkus, eq(productSkus.product, products.id)).where(eq(own ? products.producer : products.shop, active.scope.id));
  const sampleCategories=(await categories(database())).map(x=>x.name);
  const distinctProducts = [...new Map(rows.map(({ product }) => [product.id, product])).values()];
  const { error } = await searchParams;
  const errorField = error?.split(':')[0];
  const input = (key: string, label: string, numeric = false) => <label key={key}>{label}
    <input name={key} required={!['tags', 'brand'].includes(key)} type={numeric ? 'number' : 'text'} min={numeric ? 1 : undefined} aria-invalid={errorField === key || undefined}/>
    {errorField === key && <small role="alert">{error?.split(':').slice(1).join(':').trim()}</small>}
  </label>;
  const photoField = (key: string, label: string) => <label>{label}<select name={key}><option value="">Không ảnh</option>
    {Object.entries(photos).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>;
  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Sản phẩm bản nháp</h1>
    {error && !error.includes(':') && <p role="alert">{error}</p>}
    {seller && <form action={submit}>
      <h2>1. Thông tin sản phẩm</h2>
      {active.role === 'CooperativeManager' && input('producer', 'Mã Producer')}
      {Object.entries(labels).map(([key, label]) => input(key, label))}
      <label>Danh mục chính<select name="category">{sampleCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Mùa vụ<select name="season">{seasons.map((item) => <option key={item}>{item}</option>)}</select></label>
      {photoField('photo', 'Ảnh sản phẩm mẫu')}{upload()}<small>Ảnh tải lên thay ảnh mẫu và sẽ công khai sau duyệt. Không tải giấy tờ cá nhân.</small>
      <label>Bảo quản khi giao<select name="transport"><option value="ambient">Thường</option><option value="cold">Chuỗi lạnh</option></select></label>
      <label>Nhóm giao hàng<select name="shippingClass"><option value="regular">Hàng thường</option><option value="fresh">Hàng tươi</option><option value="fragile">Hàng dễ vỡ</option></select></label>
      <label>Nhóm đóng gói tương thích<input name="packingGroup" maxLength={60} placeholder="Ví dụ: thùng khô"/></label>
      <label>Thời gian giao tối đa (giờ)<input name="maxDeliveryHours" type="number" min="1" max="720" defaultValue="48" required/></label>
      <label>Hạn dùng tối thiểu lúc nhận (giờ)<input name="remainingHours" type="number" min="0" max="8760" defaultValue="0" required/></label>
      <h2>2. Biến thể đầu tiên</h2>
      {Object.entries(fields).map(([key, label]) => input(key, label, key === 'price' || key === 'grams'))}
      {photoField('skuPhoto', 'Ảnh SKU mẫu')}{upload(true)}
      <button>Lưu bản nháp</button>
    </form>}
    <h2>Xem trước bản nháp</h2>
    {distinctProducts.map((product) => <article key={product.id} aria-label={product.draft.name}><h3>{product.draft.name}</h3>{product.draft.photo && <CatalogPhoto id={product.id} draft photo={product.draft.photo} alt={product.draft.name} width={144} height={144}/>}
      <p>{product.draft.category} · {product.draft.tags} · {product.draft.season}</p>
      <p>{product.draft.origin} · {product.draft.storage}</p><p>{product.draft.ingredients} · {product.draft.process}</p>
      <ul>{rows.filter((row) => row.product.id === product.id).map(({ sku }) => <li key={sku.id}>{sku.photo && <CatalogPhoto id={product.id} draft photo={sku.photo} alt={'Ảnh '+sku.code} width={72} height={72}/>} {sku.code} · {sku.package} · {sku.grams} g · {sku.price.toLocaleString('vi-VN')} đ</li>)}</ul>
      {product.feedback&&<p role="status">{product.reviewState==='more'?'Cần bổ sung':'Từ chối'} · {product.feedback}</p>}
      {seller&&<details><summary>Chỉnh sửa và gửi duyệt lại</summary>
        <form action={submit}><input type="hidden" name="id" value={product.id}/>
          {Object.entries({...labels,manufacturer:'Nhà sản xuất'}).map(([k,label])=><label key={k}>{label}<input name={k} defaultValue={product.draft[k as keyof typeof labels]??''} required={!['brand','tags'].includes(k)}/></label>)}
          <label>Ngành hàng<select name="category" defaultValue={product.draft.category}>{sampleCategories.map(c=><option key={c}>{c}</option>)}</select></label>
          {upload()}<label>Ảnh nhãn mẫu<select name="photo" defaultValue="keep"><option value="keep">Giữ ảnh hiện tại</option><option value="">Không ảnh</option>{Object.entries(photos).map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label>
          <button name="action" value="revise">Gửi duyệt lại</button>
        </form>
        {rows.filter(r=>r.product.id===product.id).map(({sku})=><form action={submit} key={sku.id}><input type="hidden" name="id" value={sku.id}/><label>Giá mới · {sku.code}<input name="price" required type="number" min="1" defaultValue={sku.price}/></label><button name="action" value="price">Cập nhật giá ngay</button></form>)}
      </details>}
      {seller && !product.published && <details><summary>Thêm biến thể</summary>
        <form action={submit} aria-label="Thêm SKU"><input name="id" type="hidden" value={product.id}/>
          {Object.entries(fields).map(([key, label]) => input(key, label, key === 'price' || key === 'grams'))}
          {photoField('skuPhoto', 'Ảnh SKU mẫu')}{upload(true)}<button name="action" value="sku">Lưu biến thể</button>
        </form>
      </details>}
      {active.role === 'Seller' && product.published && product.producer === context.user.id && <form action={submit}>
        <input name="id" value={product.id} type="hidden"/>
        <button name="action" value={product.salesPaused ? 'resume' : 'pause'}>{product.salesPaused ? 'Mở bán lại' : 'Dừng nhận đơn mới'}</button>
      </form>}
      <p>{product.confirmed ? 'Đã xác nhận nội dung' : 'Chờ Producer xác nhận'}</p>
      {own && !product.confirmed && <form action={submit}><input name="id" type="hidden" value={product.id}/><button name="action" value="confirm">Xác nhận nội dung</button></form>}
    </article>)}
  </main>;
}
