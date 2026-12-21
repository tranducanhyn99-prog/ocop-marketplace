import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { workspace } from '../server/session';
import { database, Invalid } from '../server/account';
import { interact, saved, questions, storefront } from '../server/social';
async function send(form: FormData) {
  'use server';
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan');
  try {
    await interact(database(), ctx.active, ctx.user.id, Object.fromEntries(form) as Record<string, string>);
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect('/yeu-thich?msg=' + encodeURIComponent(e.message));
  }
  revalidatePath('/yeu-thich');
  revalidatePath('/san-pham/[id]', 'page');
  revalidatePath('/htx/[id]', 'page');
  revalidatePath('/gian-hang/[id]', 'page');
}
export function Toggle({ id, shop, on }: { id: string; shop: boolean; on: boolean }) {
  return (
    <form action={send}>
      <input type="hidden" name="id" value={id} />
      <button name="action" value={shop ? (on ? 'unfollow' : 'follow') : on ? 'unsave' : 'save'}>
        {shop ? (on ? 'Bỏ theo dõi' : 'Theo dõi gian hàng') : on ? 'Bỏ yêu thích' : 'Lưu yêu thích'}
      </button>
    </form>
  );
}
function Message({ id, reply = false }: { id: string; reply?: boolean }) {
  return (
    <form action={send}>
      <input type="hidden" name="id" value={id} />
      <label>
        {reply ? 'Phản hồi của gian hàng' : 'Câu hỏi công khai'}
        <textarea
          name="body"
          required
          maxLength={500}
          placeholder="Không ghi số điện thoại hoặc thông tin đơn hàng"
        />
      </label>
      <button name="action" value={reply ? 'reply' : 'ask'}>
        {reply ? 'Trả lời' : 'Gửi câu hỏi'}
      </button>
    </form>
  );
}
export async function Discussion({ product, shop }: { product: string; shop: string }) {
  const ctx = await workspace(),
    db = database(),
    rows = await questions(db, product);
  const canAnswer =
    ctx &&
    ['Seller', 'CooperativeManager'].includes(ctx.active.role) &&
    'id' in ctx.active.scope &&
    ctx.active.scope.id === shop;
  const list = ctx?.active.role === 'Customer' ? await saved(db, ctx.user.id) : null;
  return (
    <section>
      <h2>Hỏi đáp cùng gian hàng</h2>
      {list ? (
        <>
          <Toggle id={product} shop={false} on={list.products.some((p) => p.id === product)} />
          <Toggle id={shop} shop on={list.shops.some((p) => p.id === shop)} />
          <Link href="/yeu-thich">Xem danh sách đã lưu</Link>
          <Message id={product} />
        </>
      ) : !ctx ? (
        <Link href="/tai-khoan">Đăng nhập để lưu hoặc hỏi</Link>
      ) : null}
      {rows.length > 0 && (
        <p>
          Đã phản hồi {rows.filter((r) => r.answer).length}/{rows.length} câu hỏi
        </p>
      )}
      {rows.map((r) => (
        <article key={r.id}>
          <strong>{r.body}</strong>
          {r.answer ? (
            <p>Gian hàng · {r.answer}</p>
          ) : canAnswer ? (
            <Message id={r.id} reply />
          ) : (
            <small>Chờ gian hàng trả lời</small>
          )}
        </article>
      ))}
    </section>
  );
}
export async function ShopFeed({ id }: { id: string }) {
  const ctx = await workspace(),
    db = database();
  const rows = await storefront(db, id);
  return (
    <section>
      {ctx?.active.role === 'Customer' && (
        <Toggle id={id} shop on={(await saved(db, ctx.user.id)).shops.some((x) => x.id === id)} />
      )}
      {rows.length ? (
        rows.map((p) => (
          <Link key={p.id} href={'/san-pham/' + p.id}>
            {p.content?.name}
          </Link>
        ))
      ) : (
        <p>Chưa công bố sản phẩm hoặc chứng nhận OCOP cho gian hàng này.</p>
      )}
    </section>
  );
}
