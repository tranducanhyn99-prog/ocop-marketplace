import { and, eq, isNull, desc } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { database, Invalid } from '../../server/account';
import { workspace } from '../../server/session';
import { ratings } from '../../server/schema';
import { respond } from '../../server/ratings';
import '../tai-khoan/style.css';
async function access() {
  const ctx = await workspace();
  if (!ctx || !['Seller', 'Moderator'].includes(ctx.active.role)) redirect('/khong-gian');
  return ctx.active;
}
async function act(f: FormData) {
  'use server';
  const grant = await access();
  let msg = 'Đã cập nhật.';
  try {
    await respond(
      database(),
      grant,
      String(f.get('id')),
      String(f.get('action')),
      String(f.get('message') ?? ''),
      String(f.get('version') ?? ''),
    );
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    msg = e.message;
  }
  redirect('/danh-gia?' + new URLSearchParams({ msg }));
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const grant = await access();
  const mod = grant.role === 'Moderator';
  const rows = await database()
    .select()
    .from(ratings)
    .where(
      and(
        isNull(ratings.hidden),
        mod ? undefined : eq(ratings.shop, grant.scope.kind === 'shop' ? grant.scope.id : ''),
      ),
    )
    .orderBy(desc(ratings.created));
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>Đánh giá sau mua</h1>
      <p role="status">{(await searchParams).msg}</p>
      {rows.map((r) => (
        <form key={r.id} action={act}>
          <input type="hidden" name="version" value={(r.edited ?? r.created).toISOString()} />
          <input type="hidden" name="id" value={r.id} />
          <p>
            {r.stars} ★ · {r.body}
          </p>
          {r.reply && <p>{r.reply}</p>}
          {r.report && <p>Báo cáo · {r.report}</p>}
          <label>
            Phản hồi hoặc lý do
            <input name="message" required maxLength={1000} />
          </label>
          {mod ? (
            <>
              {r.images.map((_, i) => (
                <a key={i} href={'/danh-gia/anh?id=' + r.id + '&i=' + i}>
                  Xem ảnh {i + 1}
                </a>
              ))}
              {!!r.images.length && !r.photosApproved && (
                <button name="action" value="publish">
                  Duyệt ảnh công khai
                </button>
              )}
              <button name="action" value="hide">
                Ẩn đánh giá
              </button>
            </>
          ) : (
            <>
              <button name="action" value="reply">
                Trả lời
              </button>
              <button name="action" value="report">
                Báo cáo
              </button>
            </>
          )}
        </form>
      ))}
    </main>
  );
}
