import {baseRate} from './delivery';
import { and, asc, desc, eq, inArray, isNotNull, ne, notInArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { Invalid, requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { writeCaseEvidence } from './case-files';
import { checkoutLotBalances } from './checkout';
import { planLots, reservedStatuses } from './lot-planning';
import { validProvince } from './provinces';
import { checkoutBatches as batches, checkoutHolds as holds, checkoutOrders as orders, customerAddresses, deliveryRoutes, dispatchEvents, events, inventoryLots as lots, orderCases as cases, phoneChecks, productCertificates, products, productSkus, refunds, shippedLots } from './schema';

const hour = 3_600_000;
const beforeHandover = ['held_cod','held_online','allocated'];
const afterDelivery = ['delivered','completed'];
const afterHandover = ['shipped',...afterDelivery];
const ocopReviewStatuses = [...beforeHandover,...afterHandover];
const terminal = ['cancelled','expired'];
const activeCase = ['open','support','admin'];
const ids = (...values:string[]) => requireThat(values.every(id => z.uuid().safeParse(id).success),'Mã không hợp lệ.');
type Order = typeof orders.$inferSelect;

async function buyerOrder(db:DB, owner:string, id:string) {
  ids(id);
  const [row] = await db.select({order:orders}).from(orders).innerJoin(batches,eq(batches.id,orders.batch))
    .where(and(eq(orders.id,id),eq(batches.owner,owner))).for('update',{of:orders});
  requireThat(row,'Không tìm thấy đơn của bạn.');
  return row.order;
}
async function shopOrder(db:DB, shop:string, id:string) {
  ids(id);
  const [order] = await db.select().from(orders).where(and(eq(orders.id,id),eq(orders.shop,shop))).for('update');
  requireThat(order,'Không tìm thấy đơn của gian hàng.');
  return order;
}

async function queueRefund(db:DB,order:Order,key:string,goods:number,shipping:number,reason:string,caseId?:string) {
  const [existing] = await db.select({id:refunds.id}).from(refunds).where(and(eq(refunds.order,order.id),eq(refunds.key,key)));
  if (existing || goods + shipping === 0) return;
  const [used] = await db.select({goods:sql<number>`coalesce(sum(${refunds.goods}),0)`.mapWith(Number),shipping:sql<number>`coalesce(sum(${refunds.shipping}),0)`.mapWith(Number)})
    .from(refunds).where(eq(refunds.order,order.id));
  const captured = key === 'late' ? order.reviewAmount : order.captured;
  requireThat([goods,shipping].every(n => Number.isSafeInteger(n) && n >= 0) && used.goods + goods <= order.snapshot.goods &&
    used.shipping + shipping <= order.snapshot.fee && used.goods + used.shipping + goods + shipping <= captured,
    'Khoản hoàn vượt phần tiền hàng, phí giao hoặc số tiền đã thu của đơn.');
  await db.insert(refunds).values({order:order.id,key,method:order.snapshot.method,goods,shipping,reason,case:caseId});
}
async function queueApprovedCodRefunds(db:DB,order:Order) {
  const approved = await db.select().from(cases).where(and(eq(cases.order,order.id),eq(cases.status,'approved')));
  for (const entry of approved) {
    const line = order.snapshot.lines.find(l => l.sku === entry.sku);
    requireThat(line,'Không tìm thấy SKU trong ảnh chụp đơn.');
    // For unpaid COD, approval only allows goods, not shipping.
    await queueRefund(db,order,`case:${entry.id}`,line.unitPrice*entry.quantity,0,entry.resolution ?? entry.reason,entry.id);
  }
}
export async function cancelLocked(db:DB,order:Order,reason:string) {
  if (order.status === 'cancelled') return;
  requireThat(beforeHandover.includes(order.status),'Chỉ được tự hủy trước bàn giao.');
  await db.update(orders).set({status:'cancelled',ocopStage:null,ocopSince:null}).where(eq(orders.id,order.id));
  if (!order.captured) return;
  const [used] = await db.select({goods:sql<number>`coalesce(sum(${refunds.goods}),0)`.mapWith(Number),shipping:sql<number>`coalesce(sum(${refunds.shipping}),0)`.mapWith(Number)})
    .from(refunds).where(eq(refunds.order,order.id));
  const goods = Math.min(order.snapshot.goods - used.goods,order.captured - used.goods - used.shipping);
  const shipping = Math.min(order.snapshot.fee - used.shipping,order.captured - used.goods - used.shipping - goods);
  await queueRefund(db,order,'cancel',goods,shipping,reason);
}
export async function cancelOrder(db:DB,owner:string,id:string) {
  await db.transaction(async tx => cancelLocked(tx,await buyerOrder(tx,owner,id),'Hủy riêng đơn trước bàn giao'));
}

import { settings } from './settings';

async function routeFor(db:DB,order:Order,province:string,now:Date) {
  requireThat(validProvince(province),'Tỉnh/thành không hợp lệ.');
  const [route] = await db.select().from(deliveryRoutes).where(and(eq(deliveryRoutes.shop,order.shop),eq(deliveryRoutes.province,province),eq(deliveryRoutes.service,order.snapshot.service))).for('share');
  const rules=await settings(db);
  requireThat(route && route.hours<=rules.maxHours,'Không hỗ trợ giao ở địa chỉ mới.');
  for (const line of order.snapshot.lines) {
    const [p] = await db.select({published:products.published}).from(products).where(eq(products.id,line.product));
    requireThat(p?.published && p.published.transport !== 'cold' && route.hours <= (p.published.maxDeliveryHours ?? 48),'Không thể giao đúng thời gian cho SKU.');
  }
  return {hours:route.hours,eta:new Date(+now + route.hours*hour),fee:rules.extraFee+baseRate(route,order.snapshot.deliveryClass) + Math.ceil(order.snapshot.lines.reduce((sum,l) => sum + l.grams*l.quantity,0)/1000)*route.feePerKg};
}
async function remainingLines(db:DB,order:Order) {
  const adjusted = await db.select({sku:cases.sku,quantity:cases.quantity}).from(cases)
    .where(and(eq(cases.order,order.id),eq(cases.status,'removed')));
  return order.snapshot.lines.map(l => ({...l,quantity:l.quantity - adjusted.filter(c => c.sku === l.sku).reduce((sum,c) => sum+c.quantity,0)}));
}
async function heldLots(db:DB,id:string) {
  return db.select({hold:holds,lot:lots}).from(holds).innerJoin(lots,eq(lots.id,holds.lot))
    .where(eq(holds.order,id)).orderBy(asc(lots.id)).for('update',{of:lots});
}
function heldEligible(lines:Order['snapshot']['lines'],rows:Awaited<ReturnType<typeof heldLots>>,eta:Date) {
  return lines.some(l => l.quantity > 0) && lines.every(l => {
    const reserved = rows.filter(r => r.lot.sku === l.sku);
    return reserved.reduce((sum,r) => sum + r.hold.quantity,0) === l.quantity && reserved.every(({hold,lot}) =>
      !lot.isolated && lot.quantity >= hold.quantity && (!lot.expiresAt || +lot.expiresAt > +eta + l.remainingHours*hour));
  });
}
export async function changeOrderAddress(db:DB,owner:string,id:string,addressId:string,province:string|undefined,acceptedTotal?:number) {
  ids(addressId);
  return db.transaction(async tx => {
    const order = await buyerOrder(tx,owner,id);
    requireThat(beforeHandover.includes(order.status) && !order.sellerConfirmedAt,'Chỉ đổi địa chỉ trước khi người bán xác nhận.');
    requireThat(order.status !== 'held_online' || !!order.expiresAt && order.expiresAt > new Date(),'Đơn trực tuyến đã hết hạn.');
    const [address] = await tx.select().from(customerAddresses).where(and(eq(customerAddresses.id,addressId),eq(customerAddresses.owner,owner))).for('share');
    requireThat(address,'Địa chỉ không thuộc tài khoản.');
    requireThat(address.province && (!province || province === address.province),'Tỉnh/thành không khớp địa chỉ đã lưu.');
    // Keep the original preparation window. Legacy orders have no preparation allowance.
    const ready = order.snapshot.preparationHours === undefined ? Date.now()
      : Math.max(Date.now(), Date.parse(order.snapshot.eta) - (order.snapshot.deliveryHours ?? 0) * hour);
    const quote = await routeFor(tx,order,address.province,new Date(ready));
    const total = order.snapshot.goods + quote.fee;
    requireThat(Number.isSafeInteger(total) && total <= 2_000_000_000,'Tổng vượt giới hạn của đơn demo.');
    requireThat(order.snapshot.method === 'cod' || total === order.total,'Tổng tiền trực tuyến đã đổi; hãy hủy riêng đơn và đặt lại.');
    requireThat(heldEligible(order.snapshot.lines,await heldLots(tx,id),quote.eta),'Lô đang giữ không đủ hạn cho địa chỉ này.');
    if (total !== order.total && total !== acceptedTotal) return {ok:false as const,total};
    await tx.update(orders).set({total,snapshot:{...order.snapshot,province:address.province,address:address.address,fee:quote.fee,deliveryHours:quote.hours,eta:quote.eta.toISOString()}}).where(eq(orders.id,id));
    return {ok:true as const,total};
  });
}

export async function confirmSellerOrder(db:DB,shop:string,id:string) {
  await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,id);
    requireThat(['allocated','held_cod'].includes(order.status),'Đơn chưa sẵn sàng để xác nhận.');
    requireThat(heldEligible(await remainingLines(tx,order),await heldLots(tx,id),new Date(Math.max(Date.now(),+new Date(order.snapshot.eta)))),'Lô giữ không còn đủ điều kiện.');
    if (!order.sellerConfirmedAt) await tx.update(orders).set({status:'allocated',sellerConfirmedAt:new Date()}).where(eq(orders.id,id));
  });
}
export async function createTracking(db:DB,shop:string,id:string) {
  await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,id);
    requireThat(order.sellerConfirmedAt && order.status === 'allocated','Đơn chưa xác nhận hoặc không còn có thể tạo vận đơn.');
    if (!order.tracking) await tx.update(orders).set({tracking:`MV-${id.slice(0,8)}`}).where(eq(orders.id,id));
  });
}
async function orderCertificates(db:DB,orderIds:string[],lock:boolean) {
  if (!orderIds.length) return [];
  const query = db.select({order:orders.id,certificate:productCertificates.id,revoked:productCertificates.revoked,expiresAt:productCertificates.expiresAt}).from(orders)
    .innerJoin(productCertificates,sql`exists (
      select 1 from jsonb_array_elements(${orders.snapshot}->'lines') l
      where (l->>'product')::uuid = ${productCertificates.product} and l->'ocop'->>'certificate' = ${productCertificates.certificate}
    )`).where(inArray(orders.id,orderIds)).orderBy(asc(productCertificates.id));
  // Lock matching certificates regardless of revocation state so transitions serialize with revocation.
  return lock ? query.for('share',{of:productCertificates}) : query;
}
type OrderCertificate = Awaited<ReturnType<typeof orderCertificates>>[number];
const ocopAuditTarget = ({order,certificate}:OrderCertificate) => `order/${order}/ocop/${certificate}`;
const ocopClearanceDecisions = ['continue_delivery','released'] as const;
async function unreviewedRevocations(db:DB,certificates:OrderCertificate[]) {
  const revoked = certificates.filter(cert => cert.revoked);
  if (!revoked.length) return [];
  // Release applies only to the exact order and certificate the Admin reviewed.
  const reviews = await db.select({target:events.target}).from(events)
    .where(and(eq(events.role,'Admin'),inArray(events.after,ocopClearanceDecisions),eq(events.result,'success'),inArray(events.target,revoked.map(ocopAuditTarget))));
  const released = new Set(reviews.map(review => review.target));
  return revoked.filter(cert => !released.has(ocopAuditTarget(cert)));
}
export async function ordersWithUnreviewedOcopRevocation(db:DB,orderIds:string[],lock=false) {
  const pending = await unreviewedRevocations(db,await orderCertificates(db,orderIds,lock));
  return new Set(pending.map(cert => cert.order));
}
async function ocopIssue(db:DB,order:Order,now:Date) {
  if (!order.snapshot.lines.some(line => line.ocop)) return null;
  const certificates = await orderCertificates(db,[order.id],true);
  const revoked = afterHandover.includes(order.status) ? (await unreviewedRevocations(db,certificates)).length : certificates.some(cert => cert.revoked);
  if (revoked) return 'revoked';
  const expired = certificates.some(cert => cert.expiresAt <= now) || order.snapshot.lines.some(line => line.ocop && new Date(line.ocop.expiresAt) <= now);
  return expired ? 'expired' : null;
}
export async function fulfillOrder(db:DB,shop:string,id:string,now=new Date()) {
  await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,id);
    requireThat(order.sellerConfirmedAt && order.status === 'allocated','Đơn chưa xác nhận hoặc không còn có thể bàn giao.');
    const ocop = await ocopIssue(tx,order,now);
    requireThat(order.ocopStage !== 'admin' && (!ocop || (ocop === 'expired' && order.ocopStage === 'accepted')),'Chặn bàn giao do OCOP đang cần xử lý.');
    const [pending] = await tx.select({id:cases.id}).from(cases).where(and(eq(cases.order,id),eq(cases.kind,'recall'),inArray(cases.status,activeCase))).limit(1);
    requireThat(!pending,'Đơn còn lô đang thu hồi.');
    const rows = await heldLots(tx,id), lines = await remainingLines(tx,order);
    requireThat(heldEligible(lines,rows,new Date(Math.max(+now+(order.snapshot.deliveryHours ?? 0)*hour,+new Date(order.snapshot.eta)))),'Tồn đã giữ không còn đủ điều kiện bàn giao.');
    for (const {hold,lot} of rows) {
      const line = order.snapshot.lines.find(l => l.sku === lot.sku)!;
      const [origin] = await tx.select({producer:products.producer}).from(products).where(eq(products.id,line.product));
      requireThat(lot.producer || origin?.producer,'Không có người sản xuất để ghi nhận lô thực xuất.');
      await tx.insert(shippedLots).values({order:id,lot:lot.id,sku:lot.sku,quantity:hold.quantity,producer:lot.producer ?? origin.producer});
      await tx.update(lots).set({quantity:lot.quantity - hold.quantity}).where(eq(lots.id,lot.id));
    }
    await tx.update(orders).set({tracking:order.tracking ?? `MV-${id.slice(0,8)}`,status:'shipped',shippedAt:now}).where(eq(orders.id,id));
  });
}
export async function deliverOrder(db:DB,shop:string,id:string,now=new Date(),codCollected?:number) {
  await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,id);
    requireThat(order.status === 'shipped' || (afterDelivery.includes(order.status) && order.deliveredAt),'Chưa bàn giao vận đơn.');
    requireThat(order.ocopStage !== 'admin' && await ocopIssue(tx,order,now) !== 'revoked','Tạm dừng xử lý do OCOP bị thu hồi; chờ quản trị kiểm tra.');
    if (codCollected !== undefined) requireThat(order.snapshot.method === 'cod' && codCollected === order.total,'COD thu đủ mới được ghi nhận.');
    const capture = codCollected !== undefined && !order.codCapturedAt ? {captured:codCollected,codCapturedAt:now} : undefined;
    if (order.status === 'shipped') {
      await tx.update(orders).set({status:'delivered',deliveredAt:order.deliveredAt ?? now,...capture}).where(eq(orders.id,id));
    } else if (capture) {
      await tx.update(orders).set(capture).where(eq(orders.id,id));
    }
    if (codCollected !== undefined) await queueApprovedCodRefunds(tx,{...order,...capture});
  });
}

async function replan(db:DB,order:Order,eta:Date) {
  const lines = (await remainingLines(db,order)).sort((a,b) => a.sku.localeCompare(b.sku));
  const proposed:{id:string;quantity:number}[] = [];
  for (const line of lines) if (line.quantity > 0) {
    // Acquire lot locks in the same order as checkout; add back only this order's hold.
    const balances = await checkoutLotBalances(db,line.sku,true);
    const own = await db.select().from(holds).where(eq(holds.order,order.id));
    const eligible = planLots(balances.map(l => ({...l,quantity:l.quantity + (own.find(h => h.lot === l.id)?.quantity ?? 0)})),line.quantity,eta,line.remainingHours*hour);
    if (eligible.missing) return false;
    proposed.push(...eligible.proposal);
  }
  if (!proposed.length) return false;
  await db.delete(holds).where(eq(holds.order,order.id));
  await db.insert(holds).values(proposed.map(row => ({order:order.id,lot:row.id,quantity:row.quantity})));
  return true;
}

const ocopMessages = {
  waiting: 'Chứng nhận OCOP hết hạn. Đã yêu cầu người mua xác nhận lại.',
  reminder: 'Đã nhắc người mua xác nhận lại sau 12 giờ.',
  support: 'Đã chuyển CSKH sau 24 giờ chưa có phản hồi.',
  timeout: 'Đã hủy đơn sau 48 giờ chưa có phản hồi về OCOP.',
  admin: 'Chứng nhận OCOP bị thu hồi. Đã chuyển quản trị viên.',
  shipping_notice: 'Chứng nhận OCOP hết hạn. Đã thông báo và tiếp tục giao.',
  accepted: 'Người mua chọn tiếp tục. Đã kiểm tra lại tuyến và lô đủ điều kiện giao.',
  unavailable: 'Người mua chọn tiếp tục. Đã hủy đơn vì không thể giao đúng điều kiện.',
  declined: 'Người mua chọn hủy đơn do OCOP.',
  released: 'Quản trị viên đã xem xét thu hồi và gỡ tạm dừng.',
  continue_delivery: 'Quản trị viên đã xem xét thu hồi và cho tiếp tục giao.',
};
async function recordOcop(db:DB,order:Order,kind:keyof typeof ocopMessages,at:Date) {
  await db.insert(dispatchEvents).values({
    order:order.id, key:`ocop:${+(order.ocopSince ?? at)}:${kind}`,
    kind:`ocop_${kind}`, at, message:ocopMessages[kind],
  }).onConflictDoNothing();
}

export async function reviewOcopOrders(db:DB,now=new Date()) {
  const candidates = await db.select({id:orders.id}).from(orders)
    .where(and(inArray(orders.status,ocopReviewStatuses),sql`${orders.ocopStage} is distinct from 'admin'`,sql`exists (select 1 from jsonb_array_elements(${orders.snapshot}->'lines') l where l ? 'ocop')`));
  for (const {id} of candidates) await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id,id)).for('update');
    if (!order || !ocopReviewStatuses.includes(order.status) || order.ocopStage === 'admin') return;
    const issue = await ocopIssue(tx,order,now);
    if (!issue || (issue === 'expired' && (order.ocopStage === 'accepted' || afterDelivery.includes(order.status)))) return;
    if (issue === 'revoked' || order.status === 'shipped') {
      const stage = issue === 'revoked' ? 'admin' : 'shipping_notice';
      if (stage !== order.ocopStage) {
        await tx.update(orders).set({ocopStage:stage,ocopSince:order.ocopSince ?? now}).where(eq(orders.id,id));
        await recordOcop(tx,order,stage,now);
      }
      return;
    }
    const since = order.ocopSince ?? now;
    const elapsed = (+now - +since)/hour;
    if (elapsed >= 48) {
      await cancelLocked(tx,order,'Hết thời hạn phản hồi OCOP');
      await recordOcop(tx,order,'timeout',now);
      return;
    }
    const stage = elapsed >= 24 ? 'support' : elapsed >= 12 ? 'reminder' : 'waiting';
    if (stage !== order.ocopStage) {
      await tx.update(orders).set({ocopSince:since,ocopStage:stage}).where(eq(orders.id,id));
      await recordOcop(tx,order,stage,now);
    }
  });
  return candidates.length;
}
export async function recordOcopContact(db:DB,grant:Grant,actor:string,id:string,result:string) {
  requireThat(canAccess(grant,{action:'support:resolve',target:{kind:'platform'}}),'Chỉ CSKH được ghi liên hệ.');
  ids(id,actor);
  const reason = result.trim();
  requireThat(reason && reason.length <= 500,'Cần ghi kết quả liên hệ.');
  await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id,id)).for('update');
    requireThat(order && order.ocopStage === 'support' && beforeHandover.includes(order.status),'Đơn không chờ CSKH liên hệ.');
    await tx.insert(events).values({actor,role:grant.role,target:`order/${id}/ocop-contact`,before:'support',after:'contacted',reason});
  });
}
export async function ocopContacts(db:DB,ids:string[]) {
  if (!ids.length) return [];
  return db.select().from(events).where(inArray(events.target,ids.map(id=>`order/${id}/ocop-contact`))).orderBy(asc(events.at),asc(events.id));
}
export async function releaseOrderOcopHold(db:DB,grant:Grant,actor:string,id:string,decision:typeof ocopClearanceDecisions[number],reason:string) {
  requireThat(canAccess(grant,{action:'dispute:arbitrate',target:{kind:'platform'}}),'Chỉ quản trị viên được xử lý thu hồi OCOP.');
  ids(id);
  const why = reason.trim();
  requireThat(why && why.length <= 500,'Cần ghi lý do xử lý OCOP.');
  await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(eq(orders.id,id)).for('update');
    requireThat(order && (decision === 'continue_delivery'
      ? order.status === 'shipped' && order.shippedAt
      : decision === 'released' && afterDelivery.includes(order.status) && order.deliveredAt),'Quyết định OCOP không phù hợp trạng thái bàn giao của đơn.');
    const certificates = await orderCertificates(tx,[id],true);
    requireThat(certificates.some(cert => cert.revoked),'Đơn không có chứng nhận OCOP bị thu hồi.');
    const pending = await unreviewedRevocations(tx,certificates);
    if (!pending.length) return;
    await tx.insert(events).values(pending.map(cert => ({actor,role:grant.role,target:ocopAuditTarget(cert),before:'admin',after:decision,reason:why})));
    await tx.update(orders).set({ocopStage:null,ocopSince:null}).where(eq(orders.id,id));
    await recordOcop(tx,order,decision,new Date());
  });
}
export async function replyToOcopReview(db:DB,owner:string,id:string,proceed:boolean,now=new Date()) {
  return db.transaction(async tx => {
    const order = await buyerOrder(tx,owner,id);
    requireThat(order.ocopSince && order.ocopStage && ['waiting','reminder','support'].includes(order.ocopStage) && beforeHandover.includes(order.status),'Đơn không đang chờ phản hồi OCOP.');
    const issue = await ocopIssue(tx,order,now);
    requireThat(issue !== 'revoked','Tạm dừng xử lý do OCOP bị thu hồi; chờ quản trị kiểm tra.');
    if (+now >= +order.ocopSince + 48*hour) {
      await cancelLocked(tx,order,'Hết thời hạn phản hồi OCOP');
      await recordOcop(tx,order,'timeout',now);
      return 'cancelled';
    }
    const eta = new Date(order.snapshot.eta);
    let amendedHours:number|undefined;
    if (proceed && +now < +order.ocopSince + 48*hour && issue === 'expired') {
      try {
        const quote = await routeFor(tx,order,order.snapshot.province,now);
        if (+quote.eta <= +eta && await replan(tx,order,eta)) amendedHours=quote.hours;
      } catch (error) {
        if (!(error instanceof Invalid)) throw error;
      }
    }
    if (amendedHours === undefined) {
      await cancelLocked(tx,order,'Không thể tiếp tục giao hợp lệ sau khi OCOP hết hạn hoặc khách chọn hủy');
      await recordOcop(tx,order,proceed ? 'unavailable' : 'declined',now);
      return 'cancelled';
    }
    await tx.update(orders).set({ocopStage:'accepted',snapshot:{...order.snapshot,deliveryHours:amendedHours}}).where(eq(orders.id,id));
    await recordOcop(tx,order,'accepted',now);
    return 'accepted';
  });
}

export async function recallLot(db:DB,shop:string,id:string,reason:string) {
  ids(id);
  requireThat(reason.trim() && reason.length <= 500,'Cần lý do thu hồi.');
  const [lot] = await db.update(lots).set({isolated:true}).where(and(eq(lots.id,id),inArray(lots.sku,db.select({id:productSkus.id}).from(productSkus).where(eq(productSkus.shop,shop))))).returning();
  requireThat(lot,'Không tìm thấy lô thuộc gian hàng.');
  const shipped = await db.select({order:shippedLots.order,quantity:shippedLots.quantity}).from(shippedLots).where(eq(shippedLots.lot,id));
  const reserved = await db.select({order:holds.order,quantity:holds.quantity}).from(holds).innerJoin(orders,eq(orders.id,holds.order))
    .where(and(eq(holds.lot,id),inArray(orders.status,reservedStatuses)));
  for (const row of [...shipped,...reserved]) await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,row.order);
    if (terminal.includes(order.status)) return;
    const [created] = await tx.insert(cases).values({order:order.id,sku:lot.sku,lot:lot.id,quantity:row.quantity,kind:'recall',status:'support',reason}).onConflictDoNothing().returning();
    if (!created || !beforeHandover.includes(order.status)) return;
    if (await replan(tx,order,new Date(Math.max(Date.now(),+new Date(order.snapshot.eta))))) await tx.update(cases).set({status:'replaced',resolvedAt:new Date()}).where(eq(cases.id,created.id));
    else await tx.delete(holds).where(and(eq(holds.order,order.id),eq(holds.lot,id)));
  });
  return db.select().from(cases).where(eq(cases.lot,id));
}

export async function completeLocked(db:DB,order:Order,now:Date) {
  if (order.status === 'completed') return true;
  if (order.status !== 'delivered' || !order.deliveredAt) return false;
  if (order.ocopStage === 'admin' || await ocopIssue(db,order,now) === 'revoked') return false;
  const [pending] = await db.select({id:cases.id}).from(cases).where(and(eq(cases.order,order.id),inArray(cases.status,activeCase))).limit(1);
  if (pending) return false;
  await db.update(orders).set({status:'completed',completedAt:now}).where(eq(orders.id,order.id));
  return true;
}
export async function confirmReceived(db:DB,owner:string,id:string,now=new Date()) {
  await db.transaction(async tx => requireThat(await completeLocked(tx,await buyerOrder(tx,owner,id),now),'Đơn chưa giao đủ hoặc đang tạm giữ do OCOP/hậu mãi.'));
}
export async function completeDeliveredOrders(db:DB,now=new Date()) {
  const candidates = await db.select({id:orders.id}).from(orders)
    .where(and(eq(orders.status,'delivered'),sql`${orders.deliveredAt} <= ${new Date(+now - 72*hour).toISOString()}::timestamptz`));
  let count=0;
  for (const {id} of candidates) await db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(and(eq(orders.id,id),eq(orders.status,'delivered'))).for('update');
    if (order && await completeLocked(tx,order,now)) count++;
  });
  return count;
}

type ReturnOrder = Pick<Order,'id'|'status'|'deliveredAt'>;
async function returnEligibility(db:DB,order:ReturnOrder) {
  let receivedAt:Date, actual:Record<string,number>;
  if (order.deliveredAt && afterDelivery.includes(order.status)) {
    receivedAt = order.deliveredAt;
    const shipped = await db.select({sku:shippedLots.sku,quantity:sql<number>`sum(${shippedLots.quantity})`.mapWith(Number)})
      .from(shippedLots).where(eq(shippedLots.order,order.id)).groupBy(shippedLots.sku);
    actual = Object.fromEntries(shipped.map(row => [row.sku,row.quantity]));
  } else if (['returning','returned'].includes(order.status)) {
    const [short] = await db.select({actual:dispatchEvents.actual,at:dispatchEvents.at}).from(dispatchEvents)
      .where(and(eq(dispatchEvents.order,order.id),eq(dispatchEvents.kind,'short'),isNotNull(dispatchEvents.actual)))
      .orderBy(desc(dispatchEvents.id)).limit(1);
    if (!short?.actual) return;
    receivedAt = short.at;
    actual = short.actual;
  } else return;

  // Only cases involving received goods consume the return cap; missing and pre-handover removed units do not.
  const used = await db.select({sku:cases.sku,quantity:sql<number>`sum(${cases.quantity})`.mapWith(Number)}).from(cases)
    .where(and(eq(cases.order,order.id),ne(cases.kind,'short'),notInArray(cases.status,['declined','replaced','removed'])))
    .groupBy(cases.sku);
  const usedBySku = new Map(used.map(row => [row.sku,row.quantity]));
  const quantities = new Map(Object.entries(actual).map(([sku,n]) => [sku,n - (usedBySku.get(sku) ?? 0)] as const).filter(([,n]) => n > 0));
  return {receivedAt,quantities};
}

export async function returnableQuantities(db:DB,order:ReturnOrder):Promise<Map<string,number>> {
  return (await returnEligibility(db,order))?.quantities ?? new Map();
}

export async function openCase(db:DB,owner:string,id:string,sku:string,quantity:number,reason:string,safety:boolean,file?:File,now=new Date()) {
  ids(sku);
  requireThat(Number.isSafeInteger(quantity) && quantity > 0 && reason.trim() && reason.length <= 500,'Nội dung khiếu nại không hợp lệ.');
  return db.transaction(async tx => {
    const order = await buyerOrder(tx,owner,id);
    const eligible = await returnEligibility(tx,order);
    requireThat(eligible,'Chỉ gửi yêu cầu khi hàng đã giao.');
    requireThat(quantity <= (eligible.quantities.get(sku) ?? 0),'Số lượng vượt phần còn có thể đổi trả.');
    const group = order.snapshot.deliveryClass ?? 'regular';
    const defaults = {fresh:24,fragile:72,regular:168};
    const window = order.snapshot.returnHours ?? Number(process.env[`MV_RETURN_${group.toUpperCase()}_HOURS`] ?? defaults[group]);
    requireThat(Number.isFinite(window) && window > 0,'Cấu hình hạn đổi trả không hợp lệ.');
    const status = safety || +now >= +eligible.receivedAt + window*hour ? 'support' : 'open';
    const evidence = file?.size ? await writeCaseEvidence(file) : undefined;
    return (await tx.insert(cases).values({order:id,sku,quantity,reason,evidence,kind:safety ? 'safety':'return',status}).returning())[0];
  });
}

type CaseActor = { actor:string; role:Grant['role'] };
const caseTarget = (id:string) => `case/${id}`;

async function recordCaseDecision(db:DB,id:string,before:string,after:string,reason:string,actor?:CaseActor) {
  if (actor) await db.insert(events).values({...actor,target:caseTarget(id),before,after,reason});
}

export async function resolveCase(db:DB,id:string,decision:'approve'|'decline'|'escalate',reason:string,shipping:number,admin=false,actor?:CaseActor) {
  ids(id);
  requireThat(reason.trim() && reason.length <= 500 && Number.isSafeInteger(shipping) && shipping >= 0,'Quyết định hoặc phí giao không hợp lệ.');
  return db.transaction(async tx => {
    const [seen] = await tx.select().from(cases).where(eq(cases.id,id));
    requireThat(seen,'Không tìm thấy hồ sơ.');
    const [order] = await tx.select().from(orders).where(eq(orders.id,seen.order)).for('update');
    const [entry] = await tx.select().from(cases).where(eq(cases.id,id)).for('update');
    if (!activeCase.includes(entry.status)) return;
    requireThat(admin || entry.status === 'support','Hồ sơ đang chờ quản trị viên hoặc phản hồi người bán.');
    if (decision === 'escalate') {
      if (entry.status === 'admin') return;
      await tx.update(cases).set({status:'admin',resolution:reason}).where(eq(cases.id,id));
      await recordCaseDecision(tx,id,entry.status,'admin',reason,actor);
      return;
    }
    if (decision === 'decline') requireThat(entry.kind !== 'recall' || !beforeHandover.includes(order.status),'Không thể bỏ qua lô đã thu hồi trước bàn giao.');
    const removed = entry.kind === 'recall' && beforeHandover.includes(order.status);
    if (decision === 'approve') {
      const line = order.snapshot.lines.find(l => l.sku === entry.sku);
      requireThat(line,'Không tìm thấy SKU trong ảnh chụp đơn.');
      if (removed) requireThat(order.captured > 0,'Với đơn chưa thu, cần hủy hoặc đổi lô trước khi tiếp tục.');
      const [used] = await tx.select({sum:sql<number>`coalesce(sum(${cases.quantity}),0)`.mapWith(Number)}).from(cases)
        .where(and(eq(cases.order,order.id),eq(cases.sku,line.sku),inArray(cases.status,['approved','removed'])));
      requireThat(used.sum + entry.quantity <= line.quantity,'Không thể duyệt số lượng hoàn vượt dòng hàng.');
      if (order.captured) await queueRefund(tx,order,`case:${id}`,line.unitPrice*entry.quantity,shipping,reason,id);
      else requireThat(!shipping,'Đơn chưa thu không thể hoàn phí.');
    }
    const status = decision === 'approve' ? removed ? 'removed' : 'approved' : 'declined';
    await tx.update(cases).set({status,resolution:reason,resolvedAt:new Date()}).where(eq(cases.id,id));
    await recordCaseDecision(tx,id,entry.status,status,reason,actor);
    if (decision === 'approve' && removed && (await remainingLines(tx,order)).every(line => line.quantity === 0)) {
      await cancelLocked(tx,order,'Toàn bộ đơn trước bàn giao thuộc phần thu hồi');
    }
  });
}

export const listRefunds = (db:DB,id:string) => db.select().from(refunds).where(eq(refunds.order,id));
export async function queueLateRefund(db:DB,shop:string,id:string) {
  await db.transaction(async tx => {
    const order = await shopOrder(tx,shop,id);
    requireThat(order.reviewAmount > 0 && order.captured === 0,'Chưa có khoản thu muộn đã xác nhận.');
    await queueRefund(tx,order,'late',order.snapshot.goods,order.snapshot.fee,'Hoàn mô phỏng khoản thu muộn đã xác nhận');
  });
}
export async function completeRefund(db:DB,shop:string,id:string,actor?:string,codReference?:string) {
  ids(id);
  await db.transaction(async tx => {
    const [row] = await tx.select({refund:refunds,order:orders,owner:batches.owner}).from(refunds).innerJoin(orders,eq(orders.id,refunds.order)).innerJoin(batches,eq(batches.id,orders.batch))
      .where(and(eq(refunds.id,id),eq(orders.shop,shop))).for('update',{of:refunds});
    requireThat(row,'Không tìm thấy khoản hoàn trong gian hàng.');
    if (row.refund.status === 'completed') return;
    if (row.refund.method === 'cod') {
      const [verified] = await tx.select({owner:phoneChecks.owner}).from(phoneChecks).where(and(eq(phoneChecks.owner,row.owner),isNotNull(phoneChecks.verifiedAt)));
      requireThat(verified && /^DEMO-[A-Z0-9-]{4,40}$/.test(codReference ?? ''),'Tài chính phải xác minh tham chiếu nhận hoàn COD giả lập (DEMO-…).');
    }
    requireThat(process.env.APP_ENV !== 'production','Không hoàn mô phỏng trong production.');
    await tx.update(refunds).set({status:'completed',completedAt:new Date(),completedBy:actor}).where(eq(refunds.id,id));
    if (actor) await tx.insert(events).values({actor,role:'FinanceStaff',target:`refund/${id}`,before:'pending',after:'completed',reason:codReference || 'Hoàn theo phương thức ban đầu — mô phỏng'});
  });
}

export async function findCase(db:DB,id:string) {
  if (!z.uuid().safeParse(id).success) return;
  return (await db.select({entry:cases,shop:orders.shop,owner:batches.owner}).from(cases).innerJoin(orders,eq(orders.id,cases.order))
    .innerJoin(batches,eq(batches.id,orders.batch)).where(eq(cases.id,id)))[0];
}
export const sellerOrders = (db:DB,shop:string) => db.select().from(orders).where(and(eq(orders.shop,shop),ne(orders.status,'expired'))).orderBy(sql`${orders.id} desc`).limit(50);
export const caseFeed = (db:DB,scope:{owner:string}|{shop:string}|null) => db.select({entry:cases,order:orders,owner:batches.owner}).from(cases)
  .innerJoin(orders,eq(orders.id,cases.order)).innerJoin(batches,eq(batches.id,orders.batch))
  .where(scope ? 'owner' in scope ? eq(batches.owner,scope.owner) : eq(orders.shop,scope.shop) : undefined).orderBy(sql`${cases.createdAt} desc`).limit(100);
export async function sellerCaseResponse(db:DB,shop:string,id:string,response:string,actor?:CaseActor) {
  ids(id);
  requireThat(response.trim() && response.length <= 500,'Nhập phản hồi hợp lệ.');
  await db.transaction(async tx => {
    const [row] = await tx.update(cases).set({response,status:'support'}).where(and(eq(cases.id,id),eq(cases.status,'open'),
      inArray(cases.order,tx.select({id:orders.id}).from(orders).where(eq(orders.shop,shop))))).returning({id:cases.id});
    requireThat(row,'Không có hồ sơ chờ phản hồi thuộc gian hàng.');
    await recordCaseDecision(tx,id,'open','support',response,actor);
  });
}

export async function caseDecisions(db:DB,caseIds:string[]) {
  if (!caseIds.length) return {history:[], amounts:[]};
  const [history, amounts] = await Promise.all([
    db.select().from(events).where(inArray(events.target,caseIds.map(caseTarget))).orderBy(asc(events.id)),
    db.select({ case:refunds.case, goods:refunds.goods, shipping:refunds.shipping })
      .from(refunds).where(inArray(refunds.case,caseIds)),
  ]);
  return {history,amounts};
}
export const ocopIncidents = (db:DB) => db.select({id:orders.id,stage:orders.ocopStage,since:orders.ocopSince,status:orders.status}).from(orders)
  .where(sql`(${orders.ocopStage} in ('support','admin') and ${orders.status} <> 'cancelled') or exists (select 1 from ${events} e where e.target = 'order/' || ${orders.id}::text || '/ocop-contact')`).limit(100);
export const financeRefunds = (db:DB,shop:string) => db.select({refund:refunds}).from(refunds).innerJoin(orders,eq(orders.id,refunds.order)).where(eq(orders.shop,shop)).limit(100);
