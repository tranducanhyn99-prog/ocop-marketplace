import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq, desc } from 'drizzle-orm';
import { database, Invalid } from '../../server/account';
import { workspace } from '../../server/session';
import { moderationRules, sanctions, sanctionOrders, events, products } from '../../server/schema';
import {
  scope,
  policy,
  inspect,
  enforce,
  appeal,
  resolve,
  ruleKinds,
  measures,
} from '../../server/enforcement';
import '../tai-khoan/style.css';
async function actor() {
  const ctx = await workspace();
  if (!ctx || !['Seller', 'Moderator', 'Admin'].includes(ctx.active.role)) redirect('/khong-gian');
  return ctx;
}
async function submit(f: FormData) {
  'use server';
  const ctx = await actor(),
    db = database();
  const get = (k: string) => String(f.get(k) ?? '').trim();
  const id = get('id'),
    reason = get('reason'),
    action = get('action');
  const upload = f.get('file'),
    file = upload instanceof File ? upload : undefined;
  let msg = 'Đã cập nhật hồ sơ.';
  try {
    switch (action) {
      case 'policy':
        await policy(db, ctx, get('kind'), get('value'));
        break;
      case 'disable':
        await policy(db, ctx, 'disable', id);
        break;
      case 'enforce':
        await enforce(db, ctx, {
          product: get('product'),
          severity: get('severity'),
          measure: get('measure'),
          reason,
          evidence: get('evidence'),
          lot: get('lot'),
          file,
        });
        break;
      case 'inspect':
        await inspect(db, ctx, id, get('order'), reason);
        break;
      case 'appeal':
        await appeal(db, ctx, id, reason, file);
        break;
      case 'lift':
      case 'uphold':
        await resolve(db, ctx, id, action === 'lift', reason);
        break;
      default:
        throw new Invalid();
    }
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    msg = e.message;
  }
  redirect('/vi-pham?' + new URLSearchParams({ msg }));
}
const reason = (
  <label>
    Lý do hoặc giải trình
    <input name="reason" maxLength={500} required />
  </label>
);
const file = (
  <label>
    Ảnh riêng PNG/JPEG tối đa 500 KB
    <input type="file" name="file" accept="image/png,image/jpeg" />
  </label>
);
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await actor(),
    db = database();
  const admin = ctx.active.role === 'Admin',
    seller = ctx.active.role === 'Seller';
  const rows = await db
    .select({ c: sanctions, p: products })
    .from(sanctions)
    .innerJoin(products, eq(products.id, sanctions.product))
    .where(scope(ctx))
    .orderBy(desc(sanctions.created));
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>Vi phạm và xem xét lại</h1>
      <p>Hồ sơ mô phỏng. Chỉ dùng bằng chứng mẫu.</p>
      <p role="status">{(await searchParams).msg}</p>
      {admin && (
        <details>
          <summary>Quy tắc kiểm duyệt</summary>
          <form action={submit}>
            <label>
              Loại quy tắc
              <select name="kind">
                {Object.entries(ruleKinds).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nội dung
              <input name="value" required maxLength={500} />
            </label>
            <button name="action" value="policy">
              Thêm quy tắc
            </button>
          </form>
          {(await db.select().from(moderationRules).where(eq(moderationRules.active, true))).map((r) => (
            <form action={submit} key={r.id}>
              <input type="hidden" name="id" value={r.id} />
              {ruleKinds[r.kind as keyof typeof ruleKinds]} · {r.value}
              <button name="action" value="disable">
                Ngừng áp dụng
              </button>
            </form>
          ))}
        </details>
      )}
      {!seller && (
        <form action={submit}>
          <h2>Lập hồ sơ</h2>
          <label>
            Sản phẩm
            <select name="product" required>
              {(await db.select().from(products)).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.draft.name} · {p.id.slice(0, 8)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Mức độ
            <select name="severity">
              <option value="minor">Nhẹ</option>
              <option value="medium">Trung bình</option>
              <option value="serious">Nghiêm trọng</option>
            </select>
          </label>
          <label>
            Biện pháp
            <select name="measure">
              {Object.entries(measures)
                .filter(([k]) => admin || k !== 'lock')
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Mã lô khi cách ly
            <input name="lot" />
          </label>
          {reason}
          <label>
            Mô tả bằng chứng
            <input name="evidence" required maxLength={500} />
          </label>
          {file}
          <button name="action" value="enforce">
            Ghi quyết định
          </button>
        </form>
      )}
      {rows.map(async ({ c, p }) => (
        <article key={c.id}>
          <h2>
            {p.draft.name} ·{' '}
            {c.measure === 'reject' ? 'Từ chối sản phẩm' : measures[c.measure as keyof typeof measures]}
          </h2>
          <p>
            {({ serious: 'Nghiêm trọng', medium: 'Trung bình', minor: 'Nhẹ' } as Record<string, string>)[
              c.severity
            ] ?? c.severity}{' '}
            · {c.reason} · {c.evidence}
          </p>
          {c.file && <a href={'/vi-pham/bang-chung?id=' + c.id}>Tải bằng chứng</a>}
          {c.explanation && <p>Giải trình · {c.explanation}</p>}
          {c.attachment && <a href={'/vi-pham/bang-chung?appeal=1&id=' + c.id}>Tải ảnh giải trình</a>}
          {c.decision && (
            <p role="status">
              {c.state === 'superseded'
                ? 'Đã thay thế'
                : c.state === 'lifted'
                  ? 'Gỡ biện pháp'
                  : 'Giữ quyết định'}{' '}
              · {c.decision}
            </p>
          )}
          {((seller && c.state === 'open') || (admin && c.state === 'appeal')) && (
            <form action={submit}>
              <input type="hidden" name="id" value={c.id} />
              {reason}
              {seller ? (
                <>
                  {file}
                  <button name="action" value="appeal">
                    Yêu cầu xem xét lại
                  </button>
                </>
              ) : (
                <>
                  <button name="action" value="lift">
                    Gỡ biện pháp
                  </button>
                  <button name="action" value="uphold">
                    Giữ quyết định
                  </button>
                </>
              )}
            </form>
          )}
          {admin &&
            (await db.select().from(sanctionOrders).where(eq(sanctionOrders.sanction, c.id))).map((r) => (
              <form key={r.order} action={submit}>
                <input type="hidden" name="id" value={c.id} />
                <input type="hidden" name="order" value={r.order} />
                Đơn {r.order} · {r.note ?? 'Chờ rà soát'}
                {reason}
                <button name="action" value="inspect">
                  Ghi kết quả rà soát đơn
                </button>
              </form>
            ))}
          <details>
            <summary>Lịch sử</summary>
            {(
              await db
                .select()
                .from(events)
                .where(eq(events.target, 'sanction/' + c.id))
                .orderBy(desc(events.id))
            ).map((e) => (
              <p key={e.id}>
                {e.at.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {e.role} · {e.after} ·{' '}
                {e.reason}
              </p>
            ))}
          </details>
        </article>
      ))}
    </main>
  );
}
