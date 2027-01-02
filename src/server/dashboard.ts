import { and, eq, gte, inArray, lt, sql } from 'drizzle-orm';
import type { DB } from './account';
import type { Grant } from './authorization';
import { publicProductPredicate } from './catalog-search';
import { orderFinance } from './finance';
import { provinces } from './provinces';
import { reportPeriod, type ReportPeriod } from './report-period';
import { activity, applications, certificateRequests, checkoutBatches, checkoutOrders, inventoryLots, orderCases,
  productCertificates, products, productSkus, productViews, refunds, settlementItems, shops, users } from './schema';
import { kinds } from './seller';

const day=86400000;
const iso=(date:Date)=>date.toISOString().slice(0,10);
export const ranges={today:'Hôm nay',week:'7 ngày',recent:'30 ngày',month:'Tháng này',quarter:'Quý này',year:'Năm nay',custom:'Tùy chọn'};
export function periodFor(q:{range?:string;from?:string;to?:string},now=new Date()) {
  const range=q.range??'recent';
  if(!Object.hasOwn(ranges,range)) return;
  if(range==='custom') return q.from && q.to ? reportPeriod(q.from,q.to) : undefined;
  const local=new Date(+now+7*3600000);
  const month=local.getUTCMonth();
  if(range==='month'||range==='quarter'||range==='year') {
    const startMonth=range==='month'?month:range==='quarter'?Math.floor(month/3)*3:0;
    return reportPeriod(iso(new Date(Date.UTC(local.getUTCFullYear(),startMonth,1))),iso(local));
  }
  const offset=range==='today'?0:range==='week'?6:29;
  return reportPeriod(iso(new Date(+local-offset*day)),iso(local));
}
export function previousPeriod(p:ReportPeriod) {
  const start=new Date(+p.start-(+p.end-+p.start));
  return reportPeriod(iso(new Date(+start+7*3600000)),iso(new Date(+p.start-1+7*3600000)))!;
}
export type Metrics=Record<string,Record<string,number>>;
export type Region={products:number;coops:number;units:number;revenue:number};
export function dashboardAllowed(grant:Grant) {
  return ['Admin','Moderator','SupportStaff','Seller','WarehouseStaff','OrderStaff','FinanceStaff','CooperativeManager'].includes(grant.role);
}

export async function summary(db:DB,grant:Grant,p:ReportPeriod) {
  const {role,scope}=grant;
  const shop=scope.kind==='shop'||scope.kind==='cooperative'?scope.id:undefined;
  const admin=role==='Admin';
  const seller=role==='Seller'||role==='CooperativeManager';
  const within=(date?:Date|null)=>!!date && date>=p.start && date<p.end;
  const metrics:Metrics={};
  const regions:Record<string,Region>={};
  function region(code:string) {
    const name=provinces[code]??'Chưa có địa phương';
    return regions[name]??={products:0,coops:0,units:0,revenue:0};
  }
  const catalogue=admin||seller||role==='Moderator'||role==='WarehouseStaff';
  const finance=admin||role==='Seller'||role==='FinanceStaff';
  const allShops=admin||seller ? await db.select({id:shops.id,profile:applications.profile,active:shops.activatedAt})
    .from(shops).innerJoin(applications,eq(shops.application,applications.id))
    .where(and(eq(applications.state,'approved'),shop?eq(shops.id,shop):undefined)) : [];
  const origins=new Map(allShops.map(s=>[s.id,s.profile.province]));
  if(admin||seller) {
    const approved=allShops.filter(s=>!s.active||s.active<p.end);
    metrics['Người bán']=Object.fromEntries(kinds.map(kind=>[kind,approved.filter(s=>s.profile.kind===kind).length]));
    metrics['Người bán']['Gian đang hoạt động']=approved.filter(s=>s.active).length;
    for(const s of approved) if(s.profile.kind==='HTX') region(s.profile.province).coops++;
  }
  const rankings=new Map<string,{id:string;name:string;quantity:number}>();
  const orderStates:Record<string,number>={};
  if(finance) {
    const rows=(await orderFinance(db,shop,p.end)).filter(r=>within(r.order.deliveredAt)&&!['expired','cancelled'].includes(r.order.status));
    const settled=await db.select({order:settlementItems.order}).from(settlementItems)
      .where(and(inArray(settlementItems.order,rows.map(r=>r.order.id)),lt(settlementItems.cutoff,iso(new Date(+p.end+7*3600000)))));
    const paid=new Set(settled.map(r=>r.order));
    const returns=await db.select({goods:refunds.goods,shipping:refunds.shipping}).from(refunds)
      .innerJoin(checkoutOrders,eq(refunds.order,checkoutOrders.id)).where(and(eq(refunds.status,'completed'),
        gte(refunds.completedAt,p.start),lt(refunds.completedAt,p.end),shop?eq(checkoutOrders.shop,shop):undefined));
    metrics['Tài chính']={
      GMV:rows.reduce((sum,r)=>sum+r.order.snapshot.goods,0),
      'Tiền hàng thực bán':rows.reduce((sum,r)=>sum+r.sold,0),
      'Hoa hồng':rows.reduce((sum,r)=>sum+r.commission,0),
      'Đã hoàn':returns.reduce((sum,r)=>sum+r.goods+r.shipping,0),
      'Chờ đối soát':rows.reduce((sum,r)=>sum+(paid.has(r.order.id)||r.blocked?0:r.net),0)
    };
    if(admin||seller) for(const row of rows) {
      const place=region(origins.get(row.order.shop)??'');
      place.revenue+=row.sold;
      for(const line of row.order.snapshot.lines) {
        place.units+=line.quantity;
        const entry=rankings.get(line.product)??{id:line.product,name:line.name,quantity:0};
        entry.quantity+=line.quantity;
        rankings.set(line.product,entry);
      }
    }
  }
  if(admin||seller||role==='OrderStaff'||role==='SupportStaff') {
    const orders=await db.select({id:checkoutOrders.id,batch:checkoutOrders.batch,owner:checkoutBatches.owner,created:checkoutBatches.createdAt,status:checkoutOrders.status,
      delivered:checkoutOrders.deliveredAt,completed:checkoutOrders.completedAt}).from(checkoutOrders)
      .innerJoin(checkoutBatches,eq(checkoutBatches.id,checkoutOrders.batch))
      .where(and(lt(checkoutBatches.createdAt,p.end),shop?eq(checkoutOrders.shop,shop):undefined));
    const placed=orders.filter(o=>within(o.created));
    for (const {status} of placed) orderStates[status]=(orderStates[status]??0)+1;
    const delivered=placed.filter(o=>within(o.delivered)).length;
    metrics['Đơn hàng']={'Tổng đơn':orders.length,'Đơn mới':placed.length,'Hoàn thành':orders.filter(o=>within(o.completed)).length,
      'Đơn mới đã hủy':placed.filter(o=>o.status==='cancelled').length,};
    const funnel=metrics['Đơn hàng'];
    if (placed.length) funnel['Giao thành công (%)']=100*delivered/placed.length;
    if (admin || role==='Seller') {
      const views=await db.$count(productViews,and(gte(productViews.at,p.start),lt(productViews.at,p.end),
        shop ? eq(productViews.shop,shop) : undefined));
      funnel['Lượt xem sản phẩm']=views;
      if (views) funnel['Đặt hàng trên lượt xem (%)']=100*placed.length/views;
    }
    const cases=await db.select({entry:orderCases}).from(orderCases).innerJoin(checkoutOrders,eq(orderCases.order,checkoutOrders.id))
      .where(and(gte(orderCases.createdAt,p.start),lt(orderCases.createdAt,p.end),shop?eq(checkoutOrders.shop,shop):undefined));
    const resolved=cases.filter(c=>within(c.entry.resolvedAt));
    const received=new Set(orders.filter(o=>within(o.delivered)).map(o=>o.id));
    const returned=new Set(cases.filter(c=>c.entry.kind==='return' && received.has(c.entry.order)).map(c=>c.entry.order));
    metrics['Hậu mãi']={'Hồ sơ mới':cases.length,'Đổi trả (%)':received.size?100*returned.size/received.size:0,
      'Xử lý trung bình (giờ)':resolved.length?resolved.reduce((sum,c)=>sum+(+c.entry.resolvedAt!-+c.entry.createdAt),0)/3600000/resolved.length:0};
    if(admin) {
      const accounts=await db.select({at:users.registeredAt}).from(users);
      const active=await db.selectDistinct({id:activity.user}).from(activity).where(and(gte(activity.at,p.start),lt(activity.at,p.end)));
      const customers=new Map<string,Set<string>>();
      for(const order of orders) {
        if(!order.delivered || order.delivered>=p.end) continue;
        const visits=customers.get(order.owner)??new Set<string>();
        visits.add(order.batch);
        customers.set(order.owner,visits);
      }
      metrics['Người dùng']={'Tài khoản':accounts.filter(a=>!a.at||a.at<p.end).length,
        'Đăng ký mới':accounts.filter(a=>within(a.at)).length,
        'Mua lại':new Set(orders.filter(o=>within(o.delivered) && (customers.get(o.owner)?.size??0)>1).map(o=>o.owner)).size,
        'Đăng nhập':active.filter(a=>a.id).length};
    }
  }
  if(role==='CooperativeManager') {
    const delivered=await db.select({snapshot:checkoutOrders.snapshot}).from(checkoutOrders)
      .where(and(eq(checkoutOrders.shop,shop!),gte(checkoutOrders.deliveredAt,p.start),lt(checkoutOrders.deliveredAt,p.end)));
    for(const order of delivered) region(origins.get(shop!)??'').units+=order.snapshot.lines.reduce((n,l)=>n+l.quantity,0);
  }
  if(catalogue) {
    const items=await db.select({id:products.id,shop:products.shop,submitted:products.submittedAt,published:products.published})
      .from(products).where(and(lt(products.submittedAt,p.end),shop?eq(products.shop,shop):undefined));
    const ids=items.map(i=>i.id);
    const certRows = await db.select({cert:productCertificates}).from(productCertificates)
      .innerJoin(products,eq(productCertificates.product,products.id))
      .where(and(shop ? eq(products.shop,shop) : undefined,
        eq(productCertificates.revoked,false),eq(productCertificates.superseded,false),
        lt(productCertificates.startsAt,p.end),gte(productCertificates.expiresAt,p.end)));
    const certs = certRows.map(({cert}) => cert);
    const pending=await db.select({id:certificateRequests.id}).from(certificateRequests).where(and(inArray(certificateRequests.product,ids),
      eq(certificateRequests.state,'pending'),lt(certificateRequests.submitted,p.end)));
    const countStars=(stars:number)=>new Set(certs.filter(c=>c.stars===stars).map(c=>c.product)).size;
    metrics.OCOP={'3 sao':countStars(3),'4 sao':countStars(4),'5 sao':countStars(5),
      'Hết hạn trong 30 ngày':certs.filter(c=>+c.expiresAt<+p.end+30*day).length,'Chờ xác minh':pending.length};
    if(role!=='Moderator') {
      const lots=await db.select({lot:inventoryLots,product:productSkus.product}).from(inventoryLots)
        .innerJoin(productSkus,eq(productSkus.id,inventoryLots.sku)).where(and(inArray(productSkus.product,ids),lt(inventoryLots.receivedAt,p.end)));
      const live=lots.filter(({lot})=>!lot.isolated&&lot.quantity>0&&(!lot.expiresAt||lot.expiresAt>=p.end));
      const liveIds=new Set(live.map(l=>l.product));
      const visible=items.filter(i=>i.published);
      for(const item of visible) if(admin||seller) region(origins.get(item.shop)??'').products++;
      metrics['Sản phẩm']={'Đã công bố':visible.length,'Hồ sơ mới':items.filter(i=>within(i.submitted)).length,
        'Hết hàng':visible.filter(i=>!liveIds.has(i.id)).length,
        'Hết hạn trong 7 ngày':new Set(live.filter(l=>l.lot.expiresAt&&+l.lot.expiresAt<+p.end+7*day).map(l=>l.product)).size};
      const lotIds=lots.map(l=>l.lot.id);
      const scans=await db.$count(activity,and(inArray(activity.lot,lotIds),gte(activity.at,p.start),lt(activity.at,p.end)));
      const recalled=await db.selectDistinct({lot:orderCases.lot}).from(orderCases).where(and(inArray(orderCases.lot,lotIds),
        eq(orderCases.kind,'recall'),gte(orderCases.createdAt,p.start),lt(orderCases.createdAt,p.end)));
      metrics['Truy xuất']={'Lô lưu hành':live.length,'Quét QR':scans,'Cách ly':lots.filter(l=>l.lot.isolated).length,'Lô thu hồi':recalled.length};
    }
  }
  return {metrics,regions,orderStates,top:[...rankings.values()].sort((a,b)=>b.quantity-a.quantity).slice(0,5)};
}

export async function dashboard(db:DB,grant:Grant,p:ReportPeriod) {
  if (!dashboardAllowed(grant)) return;
  const previous=previousPeriod(p);
  const [a,b]=await Promise.all([summary(db,grant,p),summary(db,grant,previous)]);
  return {current:a.metrics,previous:b.metrics,regions:a.regions,top:a.top,previousTop:b.top,orderStates:a.orderStates,previousOrderStates:b.orderStates,previousPeriod:previous};
}

export async function bestSellers(db:DB,shop?:string) {
  const sold=sql<number>`sum(greatest(0, (line->>'quantity')::int - coalesce((select sum(${orderCases.quantity}) from ${orderCases} where ${orderCases.order}=${checkoutOrders.id} and ${orderCases.sku}::text=line->>'sku' and ${orderCases.status}='approved' and exists (select 1 from ${refunds} where ${refunds.case}=${orderCases.id} and ${refunds.order}=${checkoutOrders.id} and ${refunds.status}='completed')), 0)))`.mapWith(Number);
  return db.select({id:products.id,name:sql<string>`${products.published}->>'name'`,sold}).from(products)
    .innerJoin(shops,eq(shops.id,products.shop)).innerJoin(applications,eq(applications.id,shops.application))
    .innerJoin(checkoutOrders,eq(checkoutOrders.shop,shops.id))
    .innerJoin(sql`lateral jsonb_array_elements(${checkoutOrders.snapshot}->'lines') as line`,
      sql`line->>'product'=${products.id}::text`)
    .where(and(publicProductPredicate(),shop?eq(shops.id,shop):undefined,eq(checkoutOrders.status,'completed')))
    .groupBy(products.id).having(sql`${sold} > 0`).orderBy(sql`${sold} desc`,products.id).limit(5);
}
