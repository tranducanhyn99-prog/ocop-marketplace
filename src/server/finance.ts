import { and, asc, desc, eq, gte, inArray, isNull, lt, or, sql } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import { ordersWithUnreviewedOcopRevocation } from './after-sales';
import { checkoutOrders as orders, checkoutPayments as payments, inventoryLots, orderCases as cases, productSkus, products, refunds, settlementItems as entries, settlementPayouts as payouts, settlementPeriods as periods, shippedLots } from './schema';

const hour = 3_600_000;
const disputeStates = ['open','support','admin'];
const commission = (goods:number,rate:number) => Math.round(goods*rate/10_000);
const textDate = (d:Date) => new Date(+d + 7*hour).toISOString().slice(0,10);
export const vietnamMidnight = (day:string) => new Date(`${day}T00:00:00+07:00`);
export function monday(now:Date) {
  const local = new Date(`${textDate(now)}T00:00:00Z`);
  local.setUTCDate(local.getUTCDate() - (local.getUTCDay()+6)%7);
  return local.toISOString().slice(0,10);
}

export function financeAmounts(order:typeof orders.$inferSelect, returnedGoods:number) {
  const sold = order.deliveredAt && !['cancelled','expired'].includes(order.status) ? Math.max(0,order.snapshot.goods - returnedGoods) : 0;
  const fee = commission(sold,order.snapshot.commissionBasisPoints);
  return {sold,commission:fee,net:sold-fee};
}

export async function deliveredFinance(db: DB, shop: string, start: Date, end: Date) {
  const list = await db.select().from(orders).where(and(
    eq(orders.shop, shop), gte(orders.deliveredAt, start), lt(orders.deliveredAt, end),
  ));
  return financeRows(db, list, end);
}

export async function orderFinance(db:DB,shop?:string,cutoff?:Date) {
  const list = await db.select().from(orders).where(shop ? eq(orders.shop,shop) : undefined);
  return financeRows(db,list,cutoff);
}

async function financeRows(db:DB,list:(typeof orders.$inferSelect)[],cutoff?:Date,lockOcop=false) {
  if (!list.length) return [];
  const ids = list.map(o => o.id), payIds = list.flatMap(o => o.payment ? [o.payment] : []);
  const ocopPending = await ordersWithUnreviewedOcopRevocation(db,list.filter(o => o.snapshot.lines.some(line => line.ocop)).map(o => o.id),lockOcop);
  const codIds = list.filter(order => order.snapshot.method === 'cod').map(order => order.id);
  const unresolvedCases = await db.select({order:cases.order}).from(cases)
    .leftJoin(refunds,and(eq(refunds.order,cases.order),eq(refunds.case,cases.id)))
    .where(and(inArray(cases.order,ids),or(inArray(cases.status,disputeStates),
      and(inArray(cases.order,codIds),eq(cases.status,'approved'),isNull(refunds.id)))));
  const refundsData = await db.select().from(refunds).where(inArray(refunds.order,ids)).orderBy(asc(refunds.completedAt),asc(refunds.id));
  const payData = payIds.length ? await db.select().from(payments).where(inArray(payments.id,payIds)) : [];
  const payTotals = payIds.length ? await db.select({id:orders.payment, captured:sql<number>`sum(${orders.captured}+${orders.reviewAmount})`.mapWith(Number)})
    .from(orders).where(inArray(orders.payment,payIds)).groupBy(orders.payment) : [];
  const caseHolds = new Set(unresolvedCases.map(c => c.order));
  const refundByOrder = new Map<string,typeof refundsData>();
  for (const r of refundsData) {
    const rows = refundByOrder.get(r.order) ?? [];
    rows.push(r); refundByOrder.set(r.order,rows);
  }
  const payById = new Map(payData.map(p => [p.id,p])), totalById = new Map(payTotals.map(p => [p.id,p.captured]));
  return list.map(order => {
    const history = refundByOrder.get(order.id) ?? [];
    const completed = history.filter(r => r.status === 'completed' && r.completedAt && (!cutoff || +r.completedAt < +cutoff));
    const goodsReturned = completed.reduce((sum,r) => sum+r.goods,0);
    const shippingReturned = completed.reduce((sum,r) => sum+r.shipping,0);
    const cod = order.snapshot.method === 'cod';
    // An approved COD return still holds payout if its refund cannot be credited in this period.
    const pending = history.some(r => r.status === 'pending' || (cod && r.case && (!r.completedAt || cutoff && +r.completedAt >= +cutoff)));
    const payment = order.payment ? payById.get(order.payment) : undefined;
    const reconciled = cod ? !!order.deliveredAt && !!order.codCapturedAt && order.captured === order.total && (!cutoff || +order.codCapturedAt < +cutoff)
      : !!payment?.receivedAt && (!cutoff || +payment.receivedAt < +cutoff) && order.captured === order.total && totalById.get(payment.id) === payment.amount;
    const heldForOcop = order.ocopStage === 'admin' || ocopPending.has(order.id);
    const blocked = heldForOcop || caseHolds.has(order.id) || pending;
    const readiness = heldForOcop ? 'Tạm giữ OCOP' : blocked ? 'Tạm giữ hậu mãi' : order.status !== 'completed' ? 'Chưa hoàn thành'
      : !reconciled ? (order.captured ? 'Lệch số tiền' : 'Chưa xác nhận thu') : 'Đủ điều kiện';
    return {order, completed, goodsReturned, shippingReturned, readiness, blocked, ...financeAmounts(order,goodsReturned)};
  });
}

export async function closeSettlement(db:DB,now=new Date()) {
  requireThat(process.env.APP_ENV !== 'production','Chỉ chạy chi trả mô phỏng ngoài production.');
  const cutoff = monday(now), end = vietnamMidnight(cutoff);
  return db.transaction(async tx => {
    // ponytail: serialize one small weekly job; shard by shop if this batch ever grows.
    await tx.execute(sql`lock table ${periods} in share row exclusive mode`);
    const [last] = await tx.select().from(periods).orderBy(desc(periods.cutoff)).limit(1);
    if (last?.cutoff === cutoff) return tx.select().from(payouts).where(eq(payouts.cutoff,cutoff));
    requireThat(!last || last.cutoff < cutoff,'Không được lập kỳ đối soát lùi thời gian.');
    await tx.insert(periods).values({cutoff});
    // All case creation/resolution and handover serialize on the same order row.
    const completed = await tx.select().from(orders).where(and(eq(orders.status,'completed'),lt(orders.completedAt,end))).orderBy(asc(orders.id)).for('update');
    const rows = await financeRows(tx,completed,end,true);
    const existing = await tx.select().from(entries);
    const byOrder = new Map<string,typeof existing>();
    for (const line of existing) { const list = byOrder.get(line.order) ?? []; list.push(line); byOrder.set(line.order,list); }
    const totals = new Map<string,number>();
    const record = async (row:typeof entries.$inferInsert) => {
      await tx.insert(entries).values(row);
      totals.set(row.shop,(totals.get(row.shop) ?? 0)+row.net);
    };
    for (const row of rows) {
      const {order} = row;
      if (!order.completedAt || +order.completedAt >= +end || row.readiness !== 'Đủ điều kiện') continue;
      const previous = byOrder.get(order.id) ?? [];
      const first = previous.find(l => !l.refund);
      if (!first) {
        if (row.sold > 0) await record({cutoff,order:order.id,shop:order.shop,key:`order:${order.id}`,goods:row.sold,commission:row.commission,net:row.net});
        continue;
      }
      let goods = previous.reduce((sum,l) => sum+l.goods,0);
      let fee = previous.reduce((sum,l) => sum+l.commission,0);
      for (const refund of row.completed) {
        if (!refund.completedAt || +refund.completedAt < +vietnamMidnight(first.cutoff) || previous.some(l => l.refund === refund.id)) continue;
        const next = Math.max(0,goods-refund.goods), nextFee = commission(next,order.snapshot.commissionBasisPoints);
        await record({cutoff,shop:order.shop,order:order.id,key:`refund:${refund.id}`,refund:refund.id,original:first.id,
          goods:next-goods,commission:nextFee-fee,net:next-nextFee-(goods-fee)});
        await tx.update(refunds).set({settlementRef:first.id}).where(eq(refunds.id,refund.id));
        goods=next; fee=nextFee;
      }
    }
    const history = await tx.select().from(payouts).orderBy(desc(payouts.cutoff));
    const latest = new Map<string,number>();
    for (const row of history) if (!latest.has(row.shop)) latest.set(row.shop,row.carry);
    for (const [shop,carry] of latest) if (carry < 0 && !totals.has(shop)) totals.set(shop,0);
    if (!totals.size) return [];
    return tx.insert(payouts).values([...totals].map(([shop,net]) => {
      const opening = latest.get(shop) ?? 0, balance = opening+net;
      return {shop,cutoff,opening,net,paid:Math.max(0,balance),carry:Math.min(0,balance),paidAt:balance>0 ? now : null};
    })).returning();
  });
}

export const settlementHistory = (db:DB,shop:string) => db.select().from(payouts).where(eq(payouts.shop,shop)).orderBy(desc(payouts.cutoff));
export const settlementDetails = (db:DB,shop:string) => db.select().from(entries).where(eq(entries.shop,shop)).orderBy(desc(entries.cutoff));

// Largest remainder, deterministic producer/lot order. Capacity is applied before leftover cents are assigned.
export function apportion(total:number,slots:{key:string;weight:number;limit:number}[]) {
  const answer = new Map(slots.map(x => [x.key,0]));
  let left = total;
  while (left > 0) {
    const choices = slots.filter(x => x.weight > 0 && x.limit > answer.get(x.key)!);
    requireThat(choices.length,'Không đủ phần còn lại để phân bổ.');
    const weight = choices.reduce((sum,x) => sum+x.weight,0), roundTotal = left;
    const sorted = choices.map(x => {
      const share = BigInt(roundTotal)*BigInt(x.weight), div = BigInt(weight);
      const floor = Math.min(x.limit-answer.get(x.key)!,Number(share/div));
      answer.set(x.key,answer.get(x.key)!+floor); left -= floor;
      return {...x,remainder:Number(share%div)};
    }).sort((a,b) => b.remainder-a.remainder || a.key.localeCompare(b.key));
    for (const x of sorted) if (left && answer.get(x.key)! < x.limit) { answer.set(x.key,answer.get(x.key)!+1); left--; }
  }
  return answer;
}

type Contribution = {producer:string;sku:string;name:string;supplied:number;shipped:number;returned:number;gross:number;refunded:number;net:number;accounting:boolean};
export async function contributions(db:DB,shop:string,from:Date,to:Date) {
  const rows = await db.select({order:orders,sku:shippedLots.sku,lot:shippedLots.lot,quantity:shippedLots.quantity,
    producer:sql<string>`coalesce(${shippedLots.producer},${inventoryLots.producer},${products.producer})`})
    .from(shippedLots).innerJoin(orders,eq(orders.id,shippedLots.order)).innerJoin(inventoryLots,eq(inventoryLots.id,shippedLots.lot))
    .innerJoin(productSkus,eq(productSkus.id,shippedLots.sku)).innerJoin(products,eq(products.id,productSkus.product))
    .where(and(eq(orders.shop,shop),gte(orders.deliveredAt,from),lt(orders.deliveredAt,to))).orderBy(asc(shippedLots.lot));
  const orderIds = [...new Set(rows.map(r => r.order.id))];
  const completed = orderIds.length ? await db.select({refund:refunds,entry:cases}).from(refunds).innerJoin(cases,eq(cases.id,refunds.case))
    .where(and(inArray(refunds.order,orderIds),eq(refunds.status,'completed'),lt(refunds.completedAt,to))) : [];
  // Known returns reserve their exact lots before applying accounting-only distributions.
  completed.sort((a,b) => Number(!!b.entry.lot)-Number(!!a.entry.lot) || +a.refund.completedAt! - +b.refund.completedAt! || a.refund.id.localeCompare(b.refund.id));
  const active = rows.map(r => {
    const line = r.order.snapshot.lines.find(l => l.sku === r.sku)!;
    return {...r,name:line.name,gross:line.unitPrice*r.quantity,returned:0,refunded:0,accounting:false};
  });
  for (const {refund,entry} of completed) {
    const matching = active.filter(r => r.order.id === refund.order && r.sku === entry.sku && (!entry.lot || r.lot === entry.lot));
    if (!matching.length) continue; // Pre-handover removed units never count as delivered.
    const byProducer = new Map<string,typeof matching>();
    for (const r of matching) { const group = byProducer.get(r.producer) ?? []; group.push(r); byProducer.set(r.producer,group); }
    const split = (total:number,cap:(r:(typeof active)[number])=>number) => apportion(total,[...byProducer].map(([key,group]) =>
      ({key,weight:group.reduce((sum,r)=>sum+r.quantity,0),limit:group.reduce((sum,r)=>sum+cap(r),0)})));
    const toCount = (r:(typeof active)[number])=>r.quantity-r.returned;
    const toMoney = (r:(typeof active)[number])=>r.gross-r.refunded;
    const count=split(entry.quantity,toCount), money=split(refund.goods,toMoney);
    for (const [key,group] of byProducer) {
      const counts=apportion(count.get(key)!,group.map(r=>({key:r.lot,weight:r.quantity,limit:toCount(r)})));
      const amounts=apportion(money.get(key)!,group.map(r=>({key:r.lot,weight:r.quantity,limit:toMoney(r)})));
      for (const r of group) {
        const n=counts.get(r.lot)!, amount=amounts.get(r.lot)!;
        r.returned+=n; r.refunded+=amount; r.accounting ||= !entry.lot && (n+amount>0);
      }
    }
  }
  const supplied = await db.execute<{producer:string;sku:string;name:string;quantity:number}>(sql`
    select coalesce(l.producer,p.producer) as producer, s.id as sku, p.published->>'name' as name, sum(coalesce(l."receivedQuantity",l.quantity + coalesce(sent.n,0)))::int as quantity
    from inventory_lot l join catalog_sku s on l.sku=s.id join catalog_product p on p.id=s.product
    left join (select lot,sum(quantity) as n from checkout_shipped_lot group by lot) sent on sent.lot=l.id
    where s.shop=${shop} and l."receivedAt" >= ${from.toISOString()}::timestamptz and l."receivedAt" < ${to.toISOString()}::timestamptz
    group by coalesce(l.producer,p.producer),s.id,p.published->>'name'`);
  const result = new Map<string,Contribution>();
  const lineFor = (producer:string,sku:string,name:string) => {
    const key = `${producer}/${sku}`;
    let line = result.get(key);
    if (!line) { line={producer,sku,name,supplied:0,shipped:0,returned:0,gross:0,refunded:0,net:0,accounting:false}; result.set(key,line); }
    return line;
  };
  for (const r of supplied.rows) lineFor(r.producer,r.sku,r.name ?? r.sku).supplied=r.quantity;
  for (const r of active) {
    const line = lineFor(r.producer,r.sku,r.name);
    line.shipped+=r.quantity; line.returned+=r.returned; line.gross+=r.gross; line.refunded+=r.refunded; line.net+=r.gross-r.refunded; line.accounting ||= r.accounting;
  }
  return [...result.values()].sort((a,b) => a.producer.localeCompare(b.producer) || a.sku.localeCompare(b.sku));
}
