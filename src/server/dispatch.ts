import { preparationHours } from './delivery';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { type DB, requireThat } from './account';
import {
  checkoutOrders as orders,
  checkoutBatches as batches,
  checkoutPayments as payments,
  dispatchEvents as log,
  orderCases,
  checkoutHolds,
  inventoryLots,
  shippedLots,
} from './schema';
import {
  cancelLocked,
  completeLocked,
  confirmSellerOrder,
  createTracking,
  deliverOrder,
  fulfillOrder,
} from './after-sales';
const hour = 3600000;
type Order = typeof orders.$inferSelect;
export function timeline(db: DB, id: string) {
  return db.select().from(log).where(eq(log.order, id)).orderBy(asc(log.id));
}
async function record(db: DB, order: string, key: string, kind: string, at: Date, message: string) {
  await db.insert(log).values({ order, key, kind, at, message }).onConflictDoNothing();
}
async function locked(db: DB, id: string) {
  requireThat(z.uuid().safeParse(id).success);
  const [o] = await db.select().from(orders).where(eq(orders.id, id)).for('update');
  requireThat(o, 'Không tìm thấy đơn.');
  return o;
}
async function waitingSince(db: DB, o: Order) {
  if (o.payment) {
    const [receipt] = await db.select().from(payments).where(eq(payments.id, o.payment));
    requireThat(receipt?.receivedAt, 'Chưa nhận tiền.');
    return receipt.receivedAt;
  }
  const [batch] = await db.select().from(batches).where(eq(batches.id, o.batch));
  return batch.createdAt;
}
function confirmationSchedule(o:Order) {
  const [first,last,standard] = o.snapshot.deliveryClass === 'fresh' ? [2,5,6] : [12,22,24];
  const limit=o.snapshot.confirmHours ?? standard;
  return [Math.min(first,limit),Math.min(last,limit),limit];
}
export async function confirmBy(db: DB, o: Order) {
  return new Date(+(await waitingSince(db, o)) + confirmationSchedule(o)[2] * hour);
}
async function checkTime(db: DB, o: Order, now: Date) {
  if (o.ocopStage && ['admin', 'waiting', 'reminder', 'support'].includes(o.ocopStage)) return;
  if (!o.sellerConfirmedAt && ['held_cod', 'allocated'].includes(o.status)) {
    const elapsed = (+now - +(await waitingSince(db, o))) / hour;
    const [early, last, limit] = confirmationSchedule(o);
    if (elapsed >= limit) {
      await cancelLocked(db, o, 'Quá hạn xác nhận của người bán');
      await record(
        db,
        o.id,
        'timeout',
        'timeout',
        now,
        'Hủy vì quá hạn xác nhận. Đã giải phóng tồn.' + (o.captured ? ' Đã yêu cầu hoàn phần đã thu.' : ''),
      );
      return 'expired';
    }
    if (elapsed >= early) {
      const phase = elapsed >= last ? 'reminder2' : 'reminder1';
      await record(
        db,
        o.id,
        phase,
        phase,
        now,
        'Cần xác nhận đơn trong ' + limit + ' giờ. Đã qua ' + (elapsed >= last ? last : early) + ' giờ.',
      );
    }
  }
  if (o.status === 'delivered' && o.deliveredAt) {
    const [active] = await db
      .select()
      .from(orderCases)
      .where(and(eq(orderCases.order, o.id), inArray(orderCases.status, ['open', 'support', 'admin'])));
    if (active) return;
    const elapsed = (+now - +o.deliveredAt) / hour;
    if (elapsed >= 72) {
      if (await completeLocked(db, o, now))
        await record(db, o.id, 'auto', 'auto', now, 'Tự hoàn thành sau 72 giờ.');
    } else if (elapsed >= 24) await record(db, o.id, 'received', 'received', now, 'Bạn đã nhận đủ hàng chưa?');
  }
}
export async function orderTick(db: DB, id: string, now = new Date()) {
  return db.transaction(async (tx) => checkTime(tx, await locked(tx, id), now));
}
export async function sweepOrders(db: DB, now = new Date()) {
  const rows = await db
    .select({ id: orders.id })
    .from(orders)
    .where(inArray(orders.status, ['held_cod', 'allocated', 'delivered']));
  for (const row of rows) await orderTick(db, row.id, now);
  return rows.length;
}
export function shipBy(o: Order) {
  if (!o.sellerConfirmedAt) return;
  const latest =
    +o.sellerConfirmedAt + (o.snapshot.preparationHours ?? preparationHours(o.snapshot.deliveryClass)) * hour;
  return new Date(Math.min(latest, +new Date(o.snapshot.eta) - (o.snapshot.deliveryHours ?? 0) * hour));
}
export async function dispatch(
  db: DB,
  shop: string,
  id: string,
  action: string,
  key: string,
  now = new Date(),
  amount?: number,
  actual?: Record<string, number>,
) {
  requireThat(key && key.length <= 100);
  return db.transaction(async (tx) => {
    const o = await locked(tx, id);
    requireThat(o.shop === shop, 'Sai gian hàng.');
    const events = await timeline(tx, id);
    const replay = events.find((e) => e.key === 'event/' + key);
    if (replay) {
      if (action === 'short')
        requireThat(
          amount === undefined &&
            actual &&
            Object.keys(actual).length === Object.keys(replay.actual ?? {}).length &&
            Object.entries(actual).every(([k, v]) => v === replay.actual?.[k]),
        );
      requireThat(replay.kind === action && (action !== 'cod' || amount === o.total));
      return;
    }
    requireThat(o.ocopStage !== 'admin', 'Chờ quản trị kiểm tra OCOP.');
    const note = (message: string) => record(tx, id, 'event/' + key, action, now, message);
    if (action === 'confirm') {
      if (o.sellerConfirmedAt) return;
      requireThat(!o.ocopStage || o.ocopStage === 'accepted', 'Chờ phản hồi OCOP.');
      if ((await checkTime(tx, o, now)) === 'expired') return;
      await confirmSellerOrder(tx, shop, id);
      return note('Đã xác nhận đúng hạn.');
    }
    if (action === 'tracking') {
      if (o.tracking) return;
      await createTracking(tx, shop, id);
      return note('Đã tạo vận đơn, chưa bàn giao.');
    }
    if (action === 'ship') {
      await fulfillOrder(tx, shop, id, now);
      const deadline = shipBy(o)!;
      return note(
        'Bàn giao ' +
          (+now <= +deadline ? 'đúng hạn' : 'trễ') +
          ' · hạn ' +
          deadline.toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
      );
    }
    if (action === 'cod') {
      requireThat(
        ['delivered', 'completed'].includes(o.status) && o.snapshot.method === 'cod' && amount === o.total,
        'Chỉ ghi nhận đủ COD sau khi giao đủ.',
      );
      if (o.codCapturedAt) return;
      await deliverOrder(tx, shop, id, now, amount);
      return note('Đã đối chiếu COD mô phỏng ' + amount + ' đ.');
    }
    if (action === 'returned') {
      requireThat(o.status === 'returning');
      await tx.update(orders).set({ status: 'returned' }).where(eq(orders.id, id));
      return note('Người bán đã nhận kiện hoàn. Chờ kiểm tra hàng.');
    }

    const shipped = await tx
      .select({ lot: inventoryLots, qty: shippedLots.quantity })
      .from(shippedLots)
      .innerJoin(inventoryLots, eq(inventoryLots.id, shippedLots.lot))
      .where(eq(shippedLots.order, id))
      .orderBy(asc(inventoryLots.id))
      .for('update');
    const unsafe = shipped.some(
      ({ lot }) =>
        lot.isolated ||
        (lot.expiresAt &&
          +lot.expiresAt <=
            +now + (o.snapshot.lines.find((l) => l.sku === lot.sku)?.remainingHours ?? 0) * hour),
    );
    if (action === 'discard' || action === 'restock') {
      requireThat(
        o.status === 'returned' && !events.some((e) => ['discard', 'restock'].includes(e.kind)),
        'Kiện đã được xử lý hoặc chưa về kho.',
      );
      if (action === 'discard') return note('Kho loại hàng hoàn khỏi tồn bán được.');
      requireThat(
        shipped.length && !unsafe && !events.some((e) => e.kind === 'short'),
        'Không thể nhập lại khi giao thiếu, cách ly hoặc thiếu hạn.',
      );
      for (const { lot, qty } of shipped)
        await tx
          .update(inventoryLots)
          .set({ quantity: lot.quantity + qty })
          .where(eq(inventoryLots.id, lot.id));
      return note('Kho xác nhận đã kiểm tra và nhập đủ kiện.');
    }
    requireThat(o.status === 'shipped', 'Chưa bàn giao hoặc đã kết thúc giao.');
    const fresh = o.snapshot.deliveryClass === 'fresh';
    const prior = events.filter((e) => e.kind === 'failed' || e.kind === 'short').length;
    if (action === 'deliver') {
      requireThat(
        !unsafe && (!prior || !fresh || +now <= +new Date(o.snapshot.eta)),
        'Hàng không đủ điều kiện giao lại, ghi nhận thất bại.',
      );
      await deliverOrder(tx, shop, id, now, amount);
      return note('Giao đủ lần ' + (prior + 1) + (amount ? ' · Đã thu COD mô phỏng' : ''));
    }
    requireThat(action === 'short' || action === 'failed');
    requireThat(amount === undefined, 'Không điều chỉnh COD tại chỗ.');
    const quantities: Record<string, number> = {};
    for (const { lot, qty } of shipped) quantities[lot.sku] = (quantities[lot.sku] ?? 0) + qty;
    const lastActual = events.findLast((e) => e.kind === 'short')?.actual;
    let detail = '';
    if (action === 'short') {
      requireThat(
        actual &&
          Object.keys(actual).length === Object.keys(quantities).length &&
          Object.entries(quantities).every(
            ([sku, n]) =>
              Number.isSafeInteger(actual[sku]) && actual[sku] >= (lastActual?.[sku] ?? 0) && actual[sku] <= n,
          ) &&
          Object.entries(quantities).some(([sku, n]) => actual[sku] < n),
        'Nhập số lượng lũy kế thực giao của từng dòng.',
      );
      detail =
        ' · Lũy kế thực giao ' +
        Object.entries(quantities)
          .map(([sku, n]) => o.snapshot.lines.find((l) => l.sku === sku)?.code + ' ' + actual[sku] + '/' + n)
          .join(', ');
    }
    const returning = unsafe || prior >= (fresh ? 1 : 2) || (fresh && +now >= +new Date(o.snapshot.eta));
    if (returning) {
      // This transition runs only once under the order lock, even if the carrier replays the event.
      await tx.update(orders).set({ status: 'returning' }).where(eq(orders.id, id));
      const received = action === 'short' ? actual : lastActual;
      if (received) {
        const missing = Object.entries(quantities).filter(([sku, quantity]) => quantity > received[sku]);
        if (missing.length) {
          await tx.insert(orderCases).values(missing.map(([sku, quantity]) => ({
            order: id,
            sku,
            quantity: quantity - received[sku],
            kind: 'short',
            status: 'support',
            reason: `Giao thiếu: đã nhận ${received[sku]}/${quantity} đơn vị của kiện.`,
          })));
          detail += ' · Đã gửi CSKH xử lý giao thiếu';
        }
      }
    }
    await tx.insert(log).values({
      order: id,
      key: 'event/' + key,
      kind: action,
      at: now,
      actual: action === 'short' ? actual : null,
      message:
        (action === 'short' ? 'Giao thiếu' : 'Giao thất bại') +
        ' lần ' +
        (prior + 1) +
        (returning ? ' · Chuyển hoàn' : ' · Chờ giao lại') +
        detail,
    });
  });
}
export async function parcelLots(db: DB, id: string) {
  const rows = [];
  for (const table of [checkoutHolds, shippedLots]) {
    const lots = await db
      .select({ id: inventoryLots.id, code: inventoryLots.code, quantity: table.quantity })
      .from(table)
      .innerJoin(inventoryLots, eq(table.lot, inventoryLots.id))
      .where(eq(table.order, id));
    rows.push(...lots.map((r) => ({ ...r, label: table === checkoutHolds ? 'Đang giữ' : 'Lô thực xuất' })));
  }
  return rows;
}
