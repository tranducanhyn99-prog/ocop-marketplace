import { transferReference } from './vietqr';
import { settings } from './settings';
import {baseRate,deliveryTiming} from './delivery';
import { and, asc, eq, exists, gt, inArray, isNotNull, isNull, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import { publicProductPredicate } from './catalog-search';
import { planLots, reservedStatuses } from './lot-planning';
import { validOcop } from './ocop';
import { validProvince } from './provinces';
import { VNPAY_SANDBOX_METHOD, vnpaySandboxConfig, type VnpayCallback } from './vnpay-sandbox';
import { applications, checkoutBatches as batches, checkoutHolds as holds, checkoutOrders as orders, checkoutPayments as payments, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, productCertificates, products, productSkus, refunds, shops, users } from './schema';

export const checkoutInput = z.object({ address:z.uuid(), province:z.string().refine(validProvince), service:z.enum(['standard','express']),
  lines:z.array(z.object({ sku:z.uuid(), quantity:z.number().int().min(1).max(1000) })).min(1).max(30).refine(lines => new Set(lines.map(l => l.sku)).size === lines.length) });
const online = z.enum(['vietqr','sandbox']);
export const confirmInput = checkoutInput.extend({ key:z.uuid(), accepted:z.string().max(200_000), common:online.optional(), methods:z.record(z.string(),z.enum(['cod','vietqr','sandbox'])).optional() });
type Input = z.infer<typeof checkoutInput>;
type Confirm = z.infer<typeof confirmInput>;
const hour = 3_600_000;

export async function checkoutLotBalances(db: DB, sku: string | string[], lock = false) {
  const filter = Array.isArray(sku) ? inArray(inventoryLots.sku, sku) : eq(inventoryLots.sku, sku);
  const query = db.select().from(inventoryLots).where(filter).orderBy(asc(inventoryLots.id));
  const lots = await (lock ? query.for('update') : query);
  if (!lots.length) return [];
  const reserved = await db.select({lot:holds.lot, quantity:sql<number>`sum(${holds.quantity})`.mapWith(Number)})
    .from(holds).innerJoin(orders,eq(orders.id,holds.order))
    .where(and(inArray(holds.lot,lots.map(l => l.id)),inArray(orders.status,reservedStatuses))).groupBy(holds.lot);
  const byLot = new Map(reserved.map(row => [row.lot,row.quantity]));
  return lots.map(lot => ({ ...lot, physical:lot.quantity, reserved:byLot.get(lot.id) ?? 0, quantity:Math.max(0,lot.quantity - (byLot.get(lot.id) ?? 0)) }));
}

type Line = { sku:string; code:string; product:string; name:string; unitPrice:number; quantity:number; grams:number; remainingHours:number;
  ocop?: { certificate:string; stars:number; expiresAt:string } };
export type OrderSnapshot = { address:string; province:string; service:string; eta:string; goods:number; fee:number;
  confirmHours?:number; returnHours?:number; preparationHours?:number; deliveryHours?:number; deliveryClass?:'fresh'|'regular'|'fragile'; commissionBasisPoints:number; method:'cod'|'vietqr'|'sandbox'; lines:Line[] };

type Group = ReturnType<typeof deliveryTiming> & { key:string; shop:string; goods:number; fee:number; total:number; lines:Line[];
  grams:number; baseFee:number; feePerKg:number; proposal:{id:string;quantity:number}[] };

async function preview(db: DB, owner:string, input:Input, now:Date, lock:boolean) {
  const rules = await settings(db);
  const addressQuery = db.select().from(customerAddresses).where(and(eq(customerAddresses.id,input.address),eq(customerAddresses.owner,owner)));
  const [address] = await (lock ? addressQuery.for('share') : addressQuery);
  requireThat(address,'Địa chỉ không thuộc tài khoản.');
  requireThat(address.province && address.province === input.province,'Tỉnh/thành không khớp địa chỉ đã lưu. Cập nhật địa chỉ trước khi đặt.');
  const grouped = new Map<string,Group>();
  const blocked:{sku:string; reason:string; available:number}[] = [];
  const sorted = [...input.lines].sort((a,b) => a.sku.localeCompare(b.sku));
  if (lock) {
    await db.select({id:productSkus.id}).from(productSkus).where(inArray(productSkus.id,sorted.map(l => l.sku))).orderBy(asc(productSkus.id)).for('update');
    // Coordinate with publication/pausing and OCOP changes on the same products.
    await db.select({id:products.id}).from(products).where(inArray(products.id,db.select({id:productSkus.product}).from(productSkus).where(inArray(productSkus.id,sorted.map(l => l.sku))))).orderBy(asc(products.id)).for('share');
  }
  for (const {sku,quantity} of sorted) {
    const reject = (reason:string, available = 0) => blocked.push({sku,reason,available});
    const productQuery = db.select({variant:productSkus,content:products.published}).from(productSkus)
      .innerJoin(products,and(eq(products.id,productSkus.product),eq(products.shop,productSkus.shop)))
      .innerJoin(shops,eq(shops.id,products.shop)).innerJoin(applications,eq(applications.id,shops.application))
      .where(and(eq(productSkus.id,sku),publicProductPredicate()));
    const [row] = await (lock ? productQuery.for('share',{of:[shops,applications]}) : productQuery);
    if (!row?.content) { reject('SKU không còn được mở bán.'); continue; }
    const {variant,content} = row;
    const routeQuery = db.select().from(deliveryRoutes).where(and(eq(deliveryRoutes.shop,variant.shop),eq(deliveryRoutes.province,input.province),eq(deliveryRoutes.service,input.service)));
    const [route] = await (lock ? routeQuery.for('share') : routeQuery);
    if (!route || route.hours > rules.maxHours || content.transport === 'cold' || route.hours > (content.maxDeliveryHours ?? 48)) { reject('Không có tuyến giao đáp ứng điều kiện của SKU.'); continue; }
    const timing=deliveryTiming(content,route.hours,rules);
    const remainingHours = content.remainingHours ?? 0;
    const lotPlan = planLots(await checkoutLotBalances(db,sku,lock),quantity,new Date(+now + timing.etaHours * hour),remainingHours * hour);
    if (lotPlan.missing) { reject('Không đủ tồn đạt hạn giao.',lotPlan.available); continue; }
    const [cert] = await db.select({certificate:productCertificates.certificate,stars:productCertificates.stars,expiresAt:productCertificates.expiresAt})
      .from(productCertificates).where(and(eq(productCertificates.product,variant.product),validOcop())).orderBy(sql`${productCertificates.startsAt} desc`,asc(productCertificates.id)).limit(1);
    const key = JSON.stringify([variant.shop,timing.deliveryClass,content.storage.trim().toLowerCase(),content.packingGroup?.toLowerCase() ?? '',content.maxDeliveryHours ?? 48]);
    const group = grouped.get(key) ?? {key,shop:variant.shop,...timing,baseFee:rules.extraFee+baseRate(route,timing.deliveryClass),feePerKg:route.feePerKg,grams:0,goods:0,fee:0,total:0,lines:[],proposal:[]};
    group.grams += variant.grams * quantity;
    group.goods += variant.price * quantity;
    group.fee = group.baseFee + Math.ceil(group.grams / 1000) * group.feePerKg;
    group.total = group.goods + group.fee;
    group.lines.push({sku,code:variant.code,product:variant.product,name:content.name,unitPrice:variant.price,quantity,grams:variant.grams,remainingHours,
      ocop:cert && {...cert,expiresAt:cert.expiresAt.toISOString()}});
    group.proposal.push(...lotPlan.proposal);
    grouped.set(key,group);
  }
  const groups = [...grouped.values()];
  requireThat(groups.reduce((sum,g) => sum + g.total,0) <= 2_000_000_000,'Tổng vượt giới hạn của đơn demo.');
  const publicGroups = groups.map(g => ({key:g.key,shop:g.shop,hours:g.hours,preparationHours:g.preparationHours,etaHours:g.etaHours,goods:g.goods,fee:g.fee,total:g.total,lines:g.lines}));
  return { rules, address:address.address, groups, public:{groups:publicGroups, blocked,
    revision:JSON.stringify([address.id,address.address,input.province,input.service,publicGroups,blocked])} };
}

export async function checkoutPreview(db: DB, owner:string, input:Input, now=new Date()) {
  return (await preview(db,owner,checkoutInput.parse(input),now,false)).public;
}

export async function confirmCheckout(db:DB, owner:string, value:Confirm, now?:Date) {
  const input = confirmInput.parse(value);
  return db.transaction(async tx => {
    await tx.select({id:users.id}).from(users).where(eq(users.id,owner)).for('update');
    const request = JSON.stringify([input.address,input.province,input.service,[...input.lines].sort((a,b) => a.sku.localeCompare(b.sku)),input.accepted,input.common,input.methods && Object.entries(input.methods).sort()]);
    const [existing] = await tx.select().from(batches).where(and(eq(batches.owner,owner),eq(batches.key,input.key)));
    if (existing) {
      requireThat(existing.request === request,'Mã yêu cầu đã được dùng với nội dung khác.');
      return {ok:true as const,id:existing.id};
    }
    const [phone] = await tx.select({owner:phoneChecks.owner}).from(phoneChecks).where(and(eq(phoneChecks.owner,owner),isNotNull(phoneChecks.verifiedAt))).for('share');
    requireThat(phone,'Cần xác minh số điện thoại trước khi đặt hàng.');
    const at = now ?? new Date();
    const p = await preview(tx,owner,input,at,true);
    if (!p.groups.length || p.public.revision !== input.accepted) return {ok:false as const,preview:p.public};
    requireThat(Boolean(input.common) !== Boolean(input.methods) && (input.common || p.groups.every(g => input.methods?.[g.key])), 'Chọn phương thức cho từng đơn hoặc trả chung.');
    const minutes = p.rules.hold;
    requireThat(Number.isInteger(minutes) && minutes >= 1 && minutes <= 1440,'Thời hạn giữ hàng không hợp lệ.');
    const useVnpay = process.env.MV_VNPAY_SANDBOX === '1' && p.groups.some(g => (input.common ?? input.methods?.[g.key]) === 'sandbox');
    if (useVnpay) requireThat(vnpaySandboxConfig(),'Cấu hình VNPAY Sandbox không hợp lệ.');
    const expiresAt = new Date(+at + minutes * 60_000);
    const [batch] = await tx.insert(batches).values({owner,key:input.key,request,createdAt:at}).returning();
    async function createPayment(method:string,amount:number) {
      // Persist the provider separately from the simulator so changing env cannot change how a receipt is trusted.
      const storedMethod = useVnpay && method === 'sandbox' ? VNPAY_SANDBOX_METHOD : method;
      const deadline = storedMethod === VNPAY_SANDBOX_METHOD ? new Date(Math.floor(+expiresAt / 1000) * 1000) : expiresAt;
      if (storedMethod === VNPAY_SANDBOX_METHOD) requireThat(amount > 0,'Số tiền VNPAY Sandbox phải lớn hơn 0.');
      return (await tx.insert(payments).values({batch:batch.id,method:storedMethod,amount,expiresAt:deadline})
        .returning({id:payments.id,expiresAt:payments.expiresAt}))[0];
    }
    const common = input.common ? await createPayment(input.common,p.groups.reduce((sum,g) => sum + g.total,0)) : undefined;
    for (const g of p.groups) {
      const method = input.common ?? input.methods![g.key];
      const cod = method === 'cod';
      const payment = cod ? null : common ?? await createPayment(method,g.total);
      const [order] = await tx.insert(orders).values({batch:batch.id,shop:g.shop,total:g.total,payment:payment?.id ?? null,status:cod ? 'held_cod' : 'held_online',expiresAt:payment?.expiresAt ?? null,
        snapshot:{address:p.address,province:input.province,service:input.service,eta:new Date(+at + g.etaHours * hour).toISOString(),goods:g.goods,fee:g.fee,deliveryHours:g.hours,preparationHours:g.preparationHours,deliveryClass:g.deliveryClass,commissionBasisPoints:p.rules.commission,
          confirmHours:g.deliveryClass==='fresh'?p.rules.confirmFresh:p.rules.confirmOther,
          returnHours:p.rules[g.deliveryClass],method,lines:g.lines}}).returning();
      await tx.insert(holds).values(g.proposal.map(l => ({order:order.id,lot:l.id,quantity:l.quantity})));
    }
    return {ok:true as const,id:batch.id};
  });
}

export async function listCheckouts(db:DB, owner:string) {
  const list = await db.select({id:batches.id, createdAt:batches.createdAt}).from(batches).where(eq(batches.owner,owner)).orderBy(sql`${batches.createdAt} desc`).limit(50);
  if (!list.length) return [];
  const ids = list.map(b => b.id);
  const children = await db.select().from(orders).where(inArray(orders.batch,ids));
  const receipts = await db.select().from(payments).where(inArray(payments.batch,ids));
  const adjustments = children.length ? await db.select().from(refunds).where(inArray(refunds.order,children.map(o => o.id))) : [];
  return list.map(b => ({...b,orders:children.filter(o => o.batch === b.id),payments:receipts.filter(p => p.batch === b.id),
    refunds:adjustments.filter(r => children.some(o => o.id === r.order && o.batch === b.id))}));
}

export async function getDemoPayment(db:DB, owner:string, id:string) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({id:payments.id,method:payments.method,amount:payments.amount}).from(payments).innerJoin(batches,eq(batches.id,payments.batch))
    .where(and(eq(payments.id,id),eq(batches.owner,owner),isNull(payments.receivedAt),gt(payments.expiresAt,new Date()),
      exists(db.select({id:orders.id}).from(orders).where(and(eq(orders.payment,payments.id),eq(orders.status,'held_online'))))));
  return row;
}

export async function expireCheckout(db:DB, now=new Date()) {
  return (await db.update(orders).set({status:'expired'}).where(and(eq(orders.status,'held_online'),lte(orders.expiresAt,now))).returning({id:orders.id})).length;
}

export async function getVnpaySandboxPayment(db:DB, owner:string, id:string, now=new Date()) {
  if (!z.uuid().safeParse(id).success) return;
  const [row] = await db.select({id:payments.id,amount:payments.amount,createdAt:batches.createdAt,expiresAt:payments.expiresAt})
    .from(payments).innerJoin(batches,eq(batches.id,payments.batch))
    .where(and(eq(payments.id,id),eq(batches.owner,owner),eq(payments.method,VNPAY_SANDBOX_METHOD),isNull(payments.receivedAt),gt(payments.expiresAt,now),
      exists(db.select({id:orders.id}).from(orders).where(and(eq(orders.payment,payments.id),eq(orders.status,'held_online'))))));
  return row;
}

export async function receiveDemoPayment(db:DB, owner:string, id:string, reference:string, amount:number, capturedAt=new Date(), observedAt=capturedAt) {
  requireThat(process.env.APP_ENV !== 'production','Không nhận giao dịch mô phỏng trong production.');
  requireThat(z.uuid().safeParse(id).success && Number.isSafeInteger(amount) && Number.isFinite(+capturedAt) && +capturedAt <= +observedAt,'Giao dịch mẫu không khớp.');
  return db.transaction(async tx => {
    const [row] = await tx.select({payment:payments}).from(payments).innerJoin(batches,eq(batches.id,payments.batch))
      .where(and(eq(payments.id,id),eq(batches.owner,owner),inArray(payments.method,['vietqr','sandbox']))).for('update',{of:payments});
    requireThat(row && row.payment.amount === amount &&
      (reference === id || (row.payment.method === 'vietqr' && reference === transferReference(id))),'Mã tham chiếu hoặc số tiền không khớp.');
    if (row.payment.receivedAt) return;
    await reconcileReceipt(tx,id,capturedAt,observedAt);
  });
}

// The IPN route authenticates the callback before calling into checkout.
export async function receiveVnpaySandboxPayment(db:DB, {id,amount,capturedAt}:VnpayCallback, observedAt:Date) {
  return db.transaction(async tx => {
    const [row] = await tx.select({payment:payments,createdAt:batches.createdAt}).from(payments).innerJoin(batches,eq(batches.id,payments.batch))
      .where(and(eq(payments.id,id),eq(payments.method,VNPAY_SANDBOX_METHOD))).for('update',{of:payments});
    if (!row) return '01';
    if (row.payment.amount !== amount) return '04';
    if (row.payment.receivedAt) return '02';
    if (!capturedAt) return '00'; // Acknowledge a non-capture without changing the hold or money.
    if (+capturedAt < Math.floor(+row.createdAt / 1000) * 1000 || +capturedAt > +observedAt) return '99';
    await reconcileReceipt(tx,id,capturedAt,observedAt);
    return '00';
  });
}

// Caller holds the payment row lock and has verified its reference and amount.
async function reconcileReceipt(tx:DB, id:string, capturedAt:Date, observedAt:Date) {
  const children = await tx.select().from(orders).where(eq(orders.payment,id)).orderBy(asc(orders.id)).for('update');
  for (const order of children) {
    const valid = order.status === 'held_online' && +capturedAt < +(order.expiresAt ?? 0);
    const lotRows = valid ? await tx.select({qty:holds.quantity,lot:inventoryLots}).from(holds).innerJoin(inventoryLots,eq(inventoryLots.id,holds.lot))
      .where(eq(holds.order,order.id)).orderBy(asc(inventoryLots.id)).for('share',{of:inventoryLots}) : [];
    const fullHold = order.snapshot.lines.every(line => lotRows.filter(r => r.lot.sku === line.sku).reduce((sum,r) => sum + r.qty,0) === line.quantity);
    const canContinue = valid && fullHold && lotRows.length > 0 && lotRows.every(({lot,qty}) => {
      const line = order.snapshot.lines.find(l => l.sku === lot.sku);
      return line && !lot.isolated && lot.quantity >= qty && (!lot.expiresAt || +lot.expiresAt > Math.max(+observedAt + (order.snapshot.deliveryHours ?? 0)*hour,+new Date(order.snapshot.eta)) + line.remainingHours * hour);
    });
    await tx.update(orders).set(canContinue ? {status:'allocated',captured:order.total} : {status:order.status === 'cancelled' ? 'cancelled' : 'expired',reviewAmount:order.total}).where(eq(orders.id,order.id));
  }
  await tx.update(payments).set({receivedAt:capturedAt}).where(eq(payments.id,id));
}

export async function checkoutLotsForWarehouse(db:DB, sku:string) {
  const lots = await checkoutLotBalances(db,sku);
  const allocated = await db.select({lot:holds.lot, quantity:sql<number>`sum(${holds.quantity})`.mapWith(Number)})
    .from(holds).innerJoin(inventoryLots,eq(inventoryLots.id,holds.lot)).innerJoin(orders,eq(orders.id,holds.order))
    .where(and(eq(inventoryLots.sku,sku),eq(orders.status,'allocated'))).groupBy(holds.lot);
  const byLot = new Map(allocated.map(row => [row.lot,row.quantity]));
  return lots.map(lot => ({...lot,allocated:byLot.get(lot.id) ?? 0}));
}

export async function acceptCod(db:DB, shop:string, id:string) {
  requireThat(z.uuid().safeParse(id).success,'Mã đơn không hợp lệ.');
  return db.transaction(async tx => {
    const [order] = await tx.select().from(orders).where(and(eq(orders.id,id),eq(orders.shop,shop),eq(orders.status,'held_cod'))).for('update');
    requireThat(order,'Đơn COD không còn chờ xác nhận.');
    const rows = await tx.select({qty:holds.quantity,lot:inventoryLots}).from(holds).innerJoin(inventoryLots,eq(inventoryLots.id,holds.lot))
      .where(eq(holds.order,id)).orderBy(asc(inventoryLots.id)).for('share',{of:inventoryLots});
    requireThat(rows.length && rows.every(({lot,qty}) => {
      const line = order.snapshot.lines.find(l => l.sku === lot.sku);
      return line && !lot.isolated && lot.quantity >= qty && (!lot.expiresAt || +lot.expiresAt > Math.max(Date.now(),+new Date(order.snapshot.eta)) + line.remainingHours * hour);
    }),'Lô giữ không còn đủ điều kiện.');
    await tx.update(orders).set({status:'allocated',sellerConfirmedAt:new Date()}).where(eq(orders.id,id));
  });
}

export const listPaymentReviews = (db:DB,shop:string) => db.select({id:orders.id, payment:orders.payment, reviewAmount:orders.reviewAmount, receivedAt:payments.receivedAt})
  .from(orders).innerJoin(payments,eq(payments.id,orders.payment)).where(and(eq(orders.shop,shop),sql`${orders.reviewAmount} > 0`)).limit(50);

export const listPendingCod = (db:DB,shop:string) => db.select({id:orders.id,total:orders.total}).from(orders)
  .where(and(eq(orders.shop,shop),eq(orders.status,'held_cod'))).limit(50);
