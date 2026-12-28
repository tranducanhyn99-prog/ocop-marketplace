import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { contentLabels, editContent, editorialAllowed, editorialWorkspace } from '../../server/editorial';
import { provinces } from '../../server/provinces';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function adminWorkspace() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/quan-tri-noi-dung');
  if (!editorialAllowed(ctx.active)) redirect('/khong-gian');
  return ctx.active;
}

async function submit(form:FormData) {
  'use server';
  const grant = await adminWorkspace();
  const action = form.get('action');
  const id = String(form.get('id') ?? '') || undefined;
  const revision = String(form.get('revision') ?? '') || undefined;
  let msg = 'Đã lưu nội dung.';
  try {
    await editContent(database(),grant,{
      action,id,revision,
      draft:{
        kind:form.get('kind'),title:form.get('title'),body:form.get('body'),
        province:form.get('province'),shop:form.get('shop'),products:form.getAll('products'),
      },
    });
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    msg = error.message;
  }
  redirect('/quan-tri-noi-dung?' + new URLSearchParams({msg}));
}

export default async function Page({searchParams}:{searchParams:Promise<{msg?:string}>}) {
  const grant = await adminWorkspace();
  const [{msg},{entries,cooperatives,catalog}] = await Promise.all([searchParams,editorialWorkspace(database(),grant)]);

  function editor(row?: (typeof entries)[number]) {
    const draft = row?.draft;
    const staleProducts = draft?.products.filter(id => !catalog.some(product => product.id === id)) ?? [];
    const staleShop = draft?.shop && !cooperatives.some(shop => shop.id === draft.shop);
    return <form action={submit}>
      <input type="hidden" name="id" value={row?.id ?? ''}/>
      <input type="hidden" name="revision" value={row?.revision ?? ''}/>
      <label>Loại nội dung<select name="kind" defaultValue={draft?.kind ?? 'article'}>
        {Object.entries(contentLabels).map(([kind,label]) => <option key={kind} value={kind}>{label}</option>)}
      </select></label>
      <label>Tiêu đề<input name="title" required maxLength={150} defaultValue={draft?.title}/></label>
      <label>Nội dung<textarea name="body" required rows={5} maxLength={8000} defaultValue={draft?.body}/></label>
      <label>Địa phương<select name="province" defaultValue={draft?.province ?? ''}>
        <option value="">Không gắn địa phương</option>
        {Object.entries(provinces).map(([code,name]) => <option key={code} value={code}>{name}</option>)}
      </select></label>
      <label>HTX<select name="shop" defaultValue={draft?.shop ?? ''}>
        <option value="">Không gắn HTX</option>
        {staleShop && <option value={draft.shop}>HTX đã gắn hiện không công khai</option>}
        {cooperatives.map(({id,name}) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <label>Sản phẩm đã duyệt<select name="products" multiple size={5} defaultValue={draft?.products ?? []}>
        {staleProducts.map(id => <option key={id} value={id}>Sản phẩm hiện không công khai · {id}</option>)}
        {catalog.map(({id,name}) => <option key={id} value={id}>{name} · {id.slice(0,8)}</option>)}
      </select></label>
      <button name="action" value="save">{row ? 'Lưu bản nháp' : 'Tạo bản nháp'}</button>
    </form>;
  }

  return <main className="account"><Link href="/khong-gian">Không gian làm việc</Link><h1>Quản trị nội dung</h1>
    {msg && <p role="status">{msg}</p>}
    <section><h2>Nội dung mới</h2>{editor()}</section>
    {entries.map(row => <article key={row.id}>
      <h2>{row.draft.title}</h2>
      <p>{row.approved ? 'Bản nháp đã duyệt' : 'Bản nháp chưa duyệt'} · {row.published ? 'Có bản công bố' : 'Đang ẩn'}</p>
      {row.published && <Link href={`/bo-suu-tap/${row.id}`}>Xem bản công bố</Link>}
      <details><summary>Sửa bản nháp</summary>{editor(row)}</details>
      <form action={submit}>
        <input type="hidden" name="id" value={row.id}/>
        <input type="hidden" name="revision" value={row.revision}/>
        {!row.approved && <button name="action" value="approve">Duyệt bản đã lưu</button>}
        {row.approved && <button name="action" value="publish">Công bố bản đã duyệt</button>}
        {row.published && <button name="action" value="hide">Ẩn bản công bố</button>}
      </form>
    </article>)}
  </main>;
}
