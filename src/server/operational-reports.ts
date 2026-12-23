import { and, asc, eq, gte, inArray, lt } from 'drizzle-orm';
import type { DB } from './account';
import type { Grant } from './authorization';
import { summary } from './dashboard';
import type { Report, ReportPeriod } from './reports';
import { checkoutOrders, dispatchEvents, events, inventoryLots, orderCases, productCertificates,
  products, productSkus, sanctions, shippedLots } from './schema';

export const operationalTitles={
  overview:'Tổng quan hoạt động toàn sàn',
  orders:'Đơn hàng và tỷ lệ chuyển đổi',
  ocop:'Tình trạng chứng nhận OCOP',
  regions:'Phân bố sản phẩm theo địa phương',
  trace:'Truy xuất và thu hồi lô hàng',
  shipping:'Hiệu quả vận chuyển',
  violations:'Vi phạm và chất lượng gian hàng',
  audit:'Nhật ký hoạt động quản trị',
};
type Kind=keyof typeof operationalTitles;
export function operationalKinds({role,scope}:Grant):Kind[] {
  if(role==='Seller' && scope.kind==='shop' && scope.id) return ['orders','trace','shipping'];
  if(scope.kind!=='platform') return [];
  if(role==='Admin') return Object.keys(operationalTitles) as Kind[];
  if(role==='Moderator') return ['ocop','violations'];
  if(role==='SuperAdmin') return ['audit'];
  return [];
}

const stamp=(d:Date)=>d.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
export async function readOperational(db:DB,grant:Grant,kind:Kind,p:ReportPeriod):Promise<Report|undefined> {
  if(!operationalKinds(grant).includes(kind)) return;
  const shop=grant.scope.kind==='shop'?grant.scope.id:undefined;
  const title=operationalTitles[kind];
  const caption=p.first+' đến '+p.last+' · giờ Việt Nam';
  const {start,end}=p;
  if(kind==='overview'||kind==='orders'||kind==='regions') {
    const data=await summary(db,grant,p);
    if(kind==='regions') return {title,caption,headers:['Tỉnh thành người bán','Sản phẩm','HTX','Đã giao','Doanh thu (đ)'],
      rows:Object.entries(data.regions).map(([name,r])=>[name,r.products,r.coops,r.units,r.revenue])};
    const rows=Object.entries(data.metrics).filter(([group])=>kind==='overview'||group==='Đơn hàng')
      .flatMap(([group,metrics])=>Object.entries(metrics).map(([label,value])=>[group,label,Number(value.toFixed(2))]));
    for (const key of ['Giao thành công (%)','Đặt hàng trên lượt xem (%)']) {
      if (!(key in data.metrics['Đơn hàng'])) rows.push(['Đơn hàng',key,'Chưa đủ dữ liệu']);
    }
    return {title,caption:caption+(kind==='orders'?' · Đơn giao đủ / đơn mới và đơn mới / lượt xem sản phẩm trong kỳ':' · Trạng thái kho và hồ sơ hiện tại'),
      headers:['Nhóm','Chỉ số','Giá trị'],rows};
  }
  if(kind==='ocop') {
    const certs=await db.select({cert:productCertificates,name:products.published}).from(productCertificates)
      .innerJoin(products,eq(products.id,productCertificates.product))
      .where(and(lt(productCertificates.startsAt,end),gte(productCertificates.expiresAt,start)))
      .orderBy(productCertificates.expiresAt);
    return {title,caption:caption+' · Chứng nhận có thời hạn giao với kỳ',headers:['Sản phẩm','Số chứng nhận','Sao','Từ','Đến','Trạng thái'],
      rows:certs.map(({cert:c,name})=>[name?.name??c.product,c.certificate,c.stars,stamp(c.startsAt),stamp(c.expiresAt),
        c.revoked?'Thu hồi':c.superseded?'Đã thay thế':c.expiresAt<end?'Hết hạn trong kỳ':'Còn hiệu lực cuối kỳ'])};
  }
  if(kind==='violations') {
    const rows=await db.select().from(sanctions).where(and(gte(sanctions.created,start),lt(sanctions.created,end))).orderBy(sanctions.created);
    return {title,caption,headers:['Gian hàng','Sản phẩm','Ngày lập','Mức độ','Biện pháp','Trạng thái','Quyết định'],
      rows:rows.map(s=>[s.shop,s.product,stamp(s.created),s.severity,s.measure,s.state,s.decision??'—'])};
  }
  if(kind==='audit') {
    const rows=await db.select().from(events).where(and(inArray(events.role,['Admin','SuperAdmin','Moderator']),
      gte(events.at,start),lt(events.at,end))).orderBy(events.id);
    return {title,caption,headers:['Người thực hiện','Vai trò','Thời điểm','Đối tượng','Trước','Sau','Lý do','Kết quả'],
      rows:rows.map(e=>[e.actor,e.role,stamp(e.at),e.target,e.before,e.after,e.reason,e.result])};
  }
  if(kind==='trace') {
    const lots=await db.select({lot:inventoryLots,sku:productSkus.code}).from(inventoryLots)
      .innerJoin(productSkus,eq(inventoryLots.sku,productSkus.id))
      .where(and(lt(inventoryLots.receivedAt,end),shop?eq(productSkus.shop,shop):undefined)).orderBy(inventoryLots.receivedAt);
    const recalls=await db.select().from(orderCases).where(and(inArray(orderCases.lot,lots.map(r=>r.lot.id)),
      eq(orderCases.kind,'recall'),gte(orderCases.createdAt,start),lt(orderCases.createdAt,end)));
    return {title,caption:caption+' · Lô nhập hoặc thu hồi trong kỳ',headers:['SKU','Lô','Nhập','Trạng thái hiện tại','Đơn thu hồi','Số lượng'],
      rows:lots.flatMap(({lot,sku})=>{
        const cases=recalls.filter(c=>c.lot===lot.id);
        if(!cases.length && lot.receivedAt<start) return [];
        const prefix=[sku,lot.code,stamp(lot.receivedAt),lot.isolated?'Cách ly':'Không cách ly'];
        return cases.length?cases.map(c=>[...prefix,c.order,c.quantity]):[[...prefix,'—',0]];
      })};
  }
  const orders=await db.select().from(checkoutOrders).where(and(gte(checkoutOrders.shippedAt,start),
    lt(checkoutOrders.shippedAt,end),shop?eq(checkoutOrders.shop,shop):undefined)).orderBy(checkoutOrders.shippedAt);
  const ids=orders.map(o=>o.id);
  const lots=await db.select().from(shippedLots).where(inArray(shippedLots.order,ids));
  const shorts=await db.select().from(dispatchEvents).where(and(inArray(dispatchEvents.order,ids),
    eq(dispatchEvents.kind,'short'),lt(dispatchEvents.at,end))).orderBy(asc(dispatchEvents.id));
  const latest=new Map(shorts.filter(e=>e.actual).map(e=>[e.order,e.actual!]));
  const shipped=new Map<string,number>();
  for(const lot of lots) shipped.set(lot.order,(shipped.get(lot.order)??0)+lot.quantity);
  return {title,caption:caption+' · Theo ngày bàn giao',headers:['Đơn','Bàn giao','Xuất','Thực giao','Thiếu ghi nhận','Giao đủ','Trạng thái hiện tại'],
    rows:orders.map(o=>{
      const total=shipped.get(o.id)??0;
      const full=o.deliveredAt && o.deliveredAt<end;
      const actual=latest.get(o.id);
      const received=full?total:Object.values(actual??{}).reduce((a,b)=>a+b,0);
      return [o.id,stamp(o.shippedAt!),total,received,full||!actual?0:total-received,full?1:0,o.status];
    })};
}
