import { randomUUID } from 'node:crypto';
import { dispatch, timeline, confirmBy, shipBy, parcelLots } from '../../server/dispatch';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database, Invalid } from '../../server/account';
import { canAccess } from '../../server/authorization';
import { sellerOrders } from '../../server/after-sales';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function seller() {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/don-ban');
  const target = ctx.active.scope;
  if (target.kind !== 'shop') redirect('/khong-gian');
  const manage = canAccess(ctx.active, { action: 'orders:fulfill', target });
  const pack = canAccess(ctx.active, { action: 'inventory:manage', target });
  if (!manage && !pack) redirect('/khong-gian');
  return { shop: target.id, manage, pack };
}
async function update(form: FormData) {
  'use server';
  const { shop, manage, pack } = await seller();
  const [db, id] = [database(), String(form.get('id'))];
  let msg = 'Đã cập nhật đơn.';
  try {
    const action = String(form.get('action'));
    if (['ship', 'tracking', 'discard', 'restock'].includes(action) ? !pack : !manage) throw new Invalid();
    await dispatch(
      db,
      shop,
      id,
      action,
      String(form.get('event') ?? ''),
      new Date(),
      form.get('cod') ? Number(form.get('cod')) : undefined,
      action === 'short'
        ? Object.fromEntries(
            [...form.entries()]
              .filter(([k]) => k.startsWith('qty/'))
              .map(([k, v]) => [k.slice(4), v === '' ? NaN : Number(v)]),
          )
        : undefined,
    );
  } catch (error) {
    if (!(error instanceof Invalid)) throw error;
    msg = error.message;
  }
  redirect('/don-ban?' + new URLSearchParams({ msg }));
}
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { shop, manage, pack } = await seller();
  const [{ msg }, rows] = await Promise.all([searchParams, sellerOrders(database(), shop)]);
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link> · <Link href="/hau-mai">Hồ sơ hậu mãi</Link>
      <h1>Đơn bán</h1>
      <p>Vận chuyển và thu COD là mô phỏng P0.</p>
      {msg && <p role="status">{msg}</p>}
      {!rows.length && <p>Không có đơn.</p>}
      {rows.map(async (order) => (
        <form key={order.id} action={update} aria-label={`Đơn ${order.id}`}>
          <h2>Đơn {order.id}</h2>
          <p>
            {order.status === 'cancelled' ? 'Người mua hoặc hệ thống đã hủy' : order.status} ·{' '}
            {order.total.toLocaleString('vi-VN')} đ · {order.snapshot.method}
          </p>
          {order.snapshot.method === 'cod' && (
            <p>
              COD mô phỏng · Đã thu {order.captured.toLocaleString('vi-VN')} đ · Còn phải thu{' '}
              {(['cancelled', 'returning', 'returned'].includes(order.status)
                ? 0
                : order.total - order.captured
              ).toLocaleString('vi-VN')}{' '}
              đ
            </p>
          )}
          <p>
            Giao dự kiến{' '}
            {new Date(order.snapshot.eta).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
          </p>
          {!order.sellerConfirmedAt &&
            ['held_cod', 'allocated'].includes(order.status) &&
            (!order.ocopStage || order.ocopStage === 'accepted') && (
              <p>
                Hạn xác nhận{' '}
                {(await confirmBy(database(), order)).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
              </p>
            )}
          {order.ocopStage && <p>OCOP: {order.ocopStage === "admin" ? "Tạm dừng để quản trị kiểm tra" : order.ocopStage}</p>}
          {order.tracking && <p>Vận đơn {order.tracking}</p>}
          <input type="hidden" name="event" value={randomUUID()} />
          {order.status === 'allocated' && order.sellerConfirmedAt && (
            <p>Hạn bàn giao {shipBy(order)?.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>
          )}
          {pack &&
            (await parcelLots(database(), order.id)).map((l) => (
              <p key={l.id}>
                {l.label} {l.code} × {l.quantity}
              </p>
            ))}
          <ol>
            {(await timeline(database(), order.id)).map((e) => (
              <li key={e.id}>
                {e.at.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })} · {e.message}
              </li>
            ))}
          </ol>
          <input type="hidden" name="id" value={order.id} />
          {manage && ['held_cod', 'allocated'].includes(order.status) && !order.sellerConfirmedAt && (
            <button name="action" value="confirm">
              Xác nhận đơn
            </button>
          )}
          {pack && order.status === 'allocated' && order.sellerConfirmedAt && (
            <>
              {!order.tracking && (
                <button name="action" value="tracking">
                  Tạo mã vận đơn
                </button>
              )}
              <button name="action" value="ship">
                Xác nhận đã bàn giao
              </button>
            </>
          )}
          {manage && order.status === 'shipped' && order.ocopStage !== 'admin' && (
            <>
              {order.snapshot.method === 'cod' && (
                <label>
                  COD đã thu (đồng, để trống nếu chưa xác nhận)
                  <input type="number" name="cod" min={0} />
                </label>
              )}
              <button name="action" value="deliver">
                Xác nhận giao đủ mẫu
              </button>
              {order.snapshot.lines.map((l) => (
                <label key={l.sku}>
                  Đã giao lũy kế · {l.name}
                  <input type="number" min={0} max={l.quantity} name={'qty/' + l.sku} />
                </label>
              ))}
              <button name="action" value="short">
                Giao thiếu
              </button>
              <button name="action" value="failed">
                Giao thất bại
              </button>
            </>
          )}
          {pack && order.status === 'returned' && (
            <>
              <button name="action" value="restock">
                Kho đã kiểm tra và nhận đủ hàng đạt chuẩn
              </button>
              <button name="action" value="discard">
                Loại khỏi tồn bán được
              </button>
            </>
          )}
          {manage && order.status === 'returning' && (
            <button name="action" value="returned">
              Đã nhận kiện hoàn
            </button>
          )}
          {manage &&
            order.snapshot.method === 'cod' &&
            !order.codCapturedAt && order.ocopStage !== 'admin' &&
            ['delivered', 'completed'].includes(order.status) && (
              <>
                <label>
                  Tiền thực thu
                  <input name="cod" type="number" required />
                </label>
                <button name="action" value="cod">
                  Đối chiếu COD
                </button>
              </>
            )}
        </form>
      ))}
    </main>
  );
}
