import { and, eq, gte, lt, sql } from 'drizzle-orm';
import type { DB } from './account';
import { canAccess, type Grant } from './authorization';
import { contributions, orderFinance, settlementDetails, settlementHistory, vietnamMidnight } from './finance';
import { applications, checkoutOrders, inventoryLots, orderCases, productSkus, refunds, shops } from './schema';
import { reservedStatuses } from './lot-planning';

export const reportTitles = {
  revenue:'Doanh thu và hoa hồng', settlement:'Đối soát và chi trả', inventory:'Tồn kho và hạn dùng',
  cooperative:'Hiệu quả HTX', members:'Sản lượng và doanh thu thành viên', aftersales:'Khiếu nại, đổi trả và hoàn tiền',
} as const;
export type Kind = keyof typeof reportTitles;
export function isKind(value:string):value is Kind { return Object.hasOwn(reportTitles,value); }
export function reportPermissions(active:Grant) {
  const scope = active.scope, shop=scope.kind==='shop' ? scope.id : undefined, coop=scope.kind==='cooperative' ? scope.id : undefined;
  const finance = !!shop && canAccess(active,{action:'revenue:read',target:scope});
  const inventory = !!shop && canAccess(active,{action:'inventory:manage',target:scope});
  const support = canAccess(active,{action:'support:resolve',target:{kind:'platform'}}) || canAccess(active,{action:'dispute:arbitrate',target:{kind:'platform'}});
  const kinds:Kind[] = [...(finance ? ['revenue','settlement','cooperative','members'] as const : []),...(inventory ? ['inventory'] as const : []),
    ...(coop ? ['cooperative','members'] as const : []),...(support ? ['aftersales'] as const : [])];
  return {kinds,shop,coop,finance};
}
export function reportPeriod(from?:string,to?:string,now=new Date()) {
  const local = new Date(+now+7*3_600_000);
  const first = from ?? new Date(+local-29*86_400_000).toISOString().slice(0,10), last=to ?? local.toISOString().slice(0,10);
  const valid = (d:string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(+vietnamMidnight(d)) && new Date(+vietnamMidnight(d)+7*3_600_000).toISOString().slice(0,10) === d;
  if (!valid(first) || !valid(last)) return;
  const start=vietnamMidnight(first), end=new Date(+vietnamMidnight(last)+86_400_000);
  if (+end <= +start || +end - +start > 366*86_400_000) return;
  return {first,last,start,end};
}
export type ReportPeriod = NonNullable<ReturnType<typeof reportPeriod>>;
type Cell = string|number;
export type Report = {title:string;caption:string;headers:string[];rows:Cell[][]};
const localStamp = (date:Date|null) => date?.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}) ?? '—';

export async function readReport(db:DB,active:Grant,kind:Kind,period:ReportPeriod):Promise<Report|undefined> {
  const permission=reportPermissions(active);
  if (!permission.kinds.includes(kind)) return;
  const {start,end,first,last}=period, shop=permission.shop ?? permission.coop;
  const title=reportTitles[kind], caption=`${first} đến ${last} · giờ Việt Nam · dữ liệu P0`;
  if (kind==='revenue') {
    const rows=(await orderFinance(db,shop,end)).filter(r => r.order.deliveredAt && +r.order.deliveredAt >= +start && +r.order.deliveredAt < +end);
    return {title,caption,headers:['Đơn','Giao lúc','Đã thu','Hoàn hàng','Hoàn phí','Thực bán','Hoa hồng','Phần người bán','Đối soát'],
      rows:rows.map(r=>[r.order.id,localStamp(r.order.deliveredAt),r.order.captured,r.goodsReturned,r.shippingReturned,r.sold,r.commission,r.net,r.readiness])};
  }
  if (kind==='settlement') {
    const history=(await settlementHistory(db,shop!)).filter(r=>r.cutoff>=first && r.cutoff<=last);
    const lines=(await settlementDetails(db,shop!)).filter(r=>r.cutoff>=first && r.cutoff<=last);
    return {title,caption,headers:['Kỳ','Loại','Đơn','Khoản hoàn','Bút toán gốc','Biến động','Đã chi','Chuyển kỳ'],rows:[
      ...history.map(r=>[r.cutoff,'Tổng kỳ','—','—','—',r.net,r.paid,r.carry]),
      ...lines.map(r=>[r.cutoff,r.refund?'Điều chỉnh':'Ghi nhận',r.order,r.refund??'—',r.original??'—',r.net,'—','—']),
    ]};
  }
  if (kind==='inventory') {
    const now=new Date();
    const rows=await db.select({code:inventoryLots.code,sku:productSkus.code,quantity:inventoryLots.quantity,isolated:inventoryLots.isolated,expiry:inventoryLots.expiresAt,
      reserved:sql<number>`(select coalesce(sum(h.quantity),0) from checkout_hold h join checkout_order o on o.id=h."order"
        where h.lot=${inventoryLots.id} and o.status in (${sql.join(reservedStatuses.map(s=>sql`${s}`),sql`, `)}))`.mapWith(Number)})
      .from(inventoryLots).innerJoin(productSkus,eq(productSkus.id,inventoryLots.sku)).where(eq(productSkus.shop,shop!));
    return {title,caption:`Ảnh chụp tồn hiện tại · ${localStamp(now)} · không phải số tồn lịch sử`,headers:['SKU','Lô','Tồn vật lý','Đang giữ/phân bổ','Khả dụng tại kho','Hạn','Tình trạng'],
      rows:rows.map(r=>[r.sku,r.code,r.quantity,r.reserved,r.isolated || r.expiry && r.expiry<=now ? 0 : Math.max(0,r.quantity-r.reserved),localStamp(r.expiry),r.isolated?'Cách ly':r.expiry && r.expiry<=now?'Hết hạn':'Có thể xét giao'])};
  }
  if (kind==='members' || kind==='cooperative') {
    const [record]=await db.select({profile:applications.profile}).from(shops).innerJoin(applications,eq(applications.id,shops.application)).where(eq(shops.id,shop!));
    if (record?.profile.kind!=='HTX') return;
    const rows=await contributions(db,shop!,start,end), money=permission.finance;
    if (kind==='cooperative') {
      const members=new Set(rows.map(r=>r.producer)).size;
      const total=rows.reduce((a,r)=>({supplied:a.supplied+r.supplied,sent:a.sent+r.shipped,returned:a.returned+r.returned,net:a.net+r.net}),{supplied:0,sent:0,returned:0,net:0});
      return {title,caption,headers:['Thành viên có đóng góp','Đã cung ứng','Đã giao','Hoàn trả',...(money?['Tiền hàng ròng']:[])],rows:[[members,total.supplied,total.sent,total.returned,...(money?[total.net]:[])]]};
    }
    return {title,caption,headers:['Thành viên','Sản phẩm','Đã cung ứng','Đã giao','Hoàn trả','Cách phân bổ',...(money?['Tiền hàng gốc','Hoàn tiền hàng','Tiền hàng ròng']:[])],
      rows:rows.map(r=>[r.producer,r.name,r.supplied,r.shipped,r.returned,r.accounting?'Phân bổ kế toán':'Theo lô',...(money?[r.gross,r.refunded,r.net]:[])])};
  }
  const caseRows=await db.select().from(orderCases).where(and(gte(orderCases.createdAt,start),lt(orderCases.createdAt,end)));
  const refundRows=await db.select({refund:refunds,shop:checkoutOrders.shop}).from(refunds).innerJoin(checkoutOrders,eq(checkoutOrders.id,refunds.order)).where(and(gte(refunds.createdAt,start),lt(refunds.createdAt,end)));
  return {title,caption,headers:['Đơn','Loại','Thời điểm','Số lượng','Tiền hoàn hàng','Hoàn phí','Trạng thái'],rows:[
    ...caseRows.map(c=>[c.order,c.kind,localStamp(c.createdAt),c.quantity,'—','—',c.status]),
    ...refundRows.map(({refund:r})=>[r.order,'Hoàn tiền',localStamp(r.createdAt),'—',r.goods,r.shipping,r.status]),
  ]};
}
