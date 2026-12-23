import { and, eq, inArray } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import { canAccess, type Grant, type Request } from './authorization';
import { applications, checkoutBatches, checkoutOrders, dispatchEvents,
  invitations, shops, noticeAssignments, users, noticeReads, orderCases, productCertificates, products, productSkus, sanctions } from './schema';

import { ocopIncidents } from './after-sales';
import { checkoutLotBalances } from './checkout';
import { settings } from './settings';
type Person = {id:string; label:string};
async function handlers(db:DB, ids:string[], role:'OrderStaff'|'WarehouseStaff') {
  const result=new Map<string,Person[]>();
  if(!ids.length) return result;
  const owners=await db.select({shop:shops.id,id:shops.owner,name:applications.profile})
    .from(shops).innerJoin(applications,eq(applications.id,shops.application)).where(inArray(shops.id,ids));
  const staff=await db.select({shop:invitations.shop,id:invitations.member}).from(invitations)
    .where(and(inArray(invitations.shop,ids),eq(invitations.role,role),eq(invitations.status,'active')));
  for(const {shop,id,name} of owners) result.set(shop,[{id,label:'Chủ '+name.name+' · '+id.slice(0,8)}]);
  for(const {shop,id} of staff) {
    const group=result.get(shop);
    if(group && !group.some(p=>p.id===id)) group.push({id,label:(role==='OrderStaff'?'Đơn hàng':'Kho')+' · '+id.slice(0,8)});
  }
  return result;
}
type Alert = { queueKey?:string; canHandle:boolean; people:Person[]; key:string; topic:string; priority:string; team:string; message:string; href:string };

export async function inbox(db:DB, grant:Grant, owner:string, now=new Date()) {
  const rules=await settings(db);
  const {role,scope} = grant;
  const shop = scope.kind === 'shop' ? scope.id : undefined;
  const buyer = role === 'Customer' && scope.kind === 'self' && scope.id === owner;
  const seller = shop && ['Seller','OrderStaff'].includes(role);
  const alerts:Alert[] = [];
  const labels:Record<string,string>={
    held_cod:'Chờ xác nhận COD',held_online:'Chờ thanh toán',allocated:'Đã phân bổ hàng',expired:'Hết hạn',
    cancelled:'Đã hủy',shipped:'Đã bàn giao',returning:'Đang chuyển hoàn',returned:'Đã hoàn kiện',
    delivered:'Đã giao đủ',completed:'Đã hoàn thành',support:'Chuyển CSKH',admin:'Chờ quản trị',
    waiting:'Chờ phản hồi',reminder:'Nhắc phản hồi',shipping_notice:'Cảnh báo khi vận chuyển',
    accepted:'Đã chấp nhận',short:'Giao thiếu',recall:'Thu hồi',return:'Đổi trả',safety:'An toàn',
    open:'Đang mở',approved:'Đã duyệt',rejected:'Từ chối',lifted:'Đã gỡ',hide:'Ẩn sản phẩm',
    lock:'Khóa gian hàng',suspend:'Tạm đình chỉ'
  };
  const label=(value:string)=>labels[value]??value;
  const permits=(action:Request['action'])=>canAccess(grant,{action,target:{kind:'platform'}});
  function add(key:string,topic:string,team:string,message:string,href:string,urgent=false,people:Person[]=[],shared=false,canHandle=false) {
    alerts.push({canHandle,queueKey:shared && scope.kind==='platform' ? key : undefined,people,key:role+'/'+key,topic,team,message,href,priority:urgent?'Cao':'Thường'});
  }
  const orderTeam=seller ? (await handlers(db,[shop!],'OrderStaff')).get(shop!) : undefined;
  if (buyer || seller) {
    const orders = await db.select({order:checkoutOrders}).from(checkoutOrders)
      .innerJoin(checkoutBatches,eq(checkoutBatches.id,checkoutOrders.batch))
      .where(buyer ? eq(checkoutBatches.owner,owner) : eq(checkoutOrders.shop,shop!));
    const href = buyer ? '/don-hang' : '/don-ban';
    for (const {order} of orders) {
      add(order.id+'/'+order.status,'Đơn hàng',buyer?'Người mua':'Bán hàng',
        'Đơn '+order.id+' · '+label(order.status),href,false,orderTeam);
      if (order.ocopStage) add(order.id+'/ocop/'+order.ocopStage,'OCOP','Kiểm duyệt',
        'Đơn '+order.id+' · '+label(order.ocopStage),href,true);
    }
    const reminders = await db.select().from(dispatchEvents).where(and(
      inArray(dispatchEvents.order,orders.map(r=>r.order.id)),
      inArray(dispatchEvents.kind,buyer?['received']:['reminder1','reminder2','timeout'])));
    for (const event of reminders) add('event/'+event.id,'Đơn hàng',buyer?'Người mua':'Bán hàng','Đơn '+event.order+' · '+event.message,href,true,orderTeam);
  }
  if (role==='SupportStaff' || role==='Admin') {
    for(const incident of await ocopIncidents(db)) {
      if(role==='SupportStaff' && incident.stage!=='support') continue;
      const support=incident.stage==='support';
      add('ocop/'+incident.id+'/'+incident.stage,'OCOP',support?'CSKH':'Quản trị',
        'Đơn '+incident.id+(support?' cần liên hệ người mua':' cần xử lý thu hồi'),'/hau-mai',true,[],true,
        support ? permits('support:resolve') :
          permits('dispute:arbitrate') && ['shipped','delivered','completed'].includes(incident.status));
    }
  }
  if (buyer || seller || role==='SupportStaff' || role==='Admin') {
    const cases=await db.select({entry:orderCases,shopId:checkoutOrders.shop}).from(orderCases)
      .innerJoin(checkoutOrders,eq(orderCases.order,checkoutOrders.id))
      .innerJoin(checkoutBatches,eq(checkoutOrders.batch,checkoutBatches.id))
      .where(buyer?eq(checkoutBatches.owner,owner):seller?eq(checkoutOrders.shop,shop!):undefined);
    // Only an open return is still handled by the shop. Never expose staff to buyers.
    const teams=buyer ? new Map<string,Person[]>() : seller ? new Map([[shop!,orderTeam]]) :
      await handlers(db,[...new Set(cases.filter(c=>c.entry.status==='open').map(c=>c.shopId))],'OrderStaff');
    for(const {entry,shopId} of cases) add('case/'+entry.id+'/'+entry.status,'Hậu mãi','CSKH',
      'Đơn '+entry.order+' · '+label(entry.kind)+' · '+label(entry.status),buyer?'/don-hang':seller?'/don-ban':'/hau-mai',!entry.resolvedAt,entry.status==='open'?teams.get(shopId):undefined,
      !entry.resolvedAt && ['support','admin'].includes(entry.status),
      permits('dispute:arbitrate') || (entry.status==='support' && permits('support:resolve')));
  }
  if (shop && ['Seller','WarehouseStaff'].includes(role)) {
    const warehouse=(await handlers(db,[shop],'WarehouseStaff')).get(shop);
    const skus=await db.select().from(productSkus).where(eq(productSkus.shop,shop));
    for(const sku of skus) {
      const lots=await checkoutLotBalances(db,sku.id);
      let stock=0;
      for(const lot of lots) {
        if(lot.isolated) add('lot/'+lot.id,'Kho','Kho',sku.code+' · '+lot.code+' · Cách ly','/kho-hang',true,warehouse);
        else if(!lot.expiresAt || lot.expiresAt>now) stock+=lot.quantity;
      }
      if(stock<rules.lowStock) add('stock/'+sku.id,'Kho','Kho',sku.code+' · Còn '+stock,'/kho-hang',stock===0,warehouse);
    }
  }
  const moderator = role==='Admin' || role==='Moderator';
  if (moderator || (role==='Seller' && shop)) {
    const certs=await db.select({cert:productCertificates}).from(productCertificates)
      .innerJoin(products,eq(products.id,productCertificates.product))
      .where(and(eq(productCertificates.superseded,false),moderator?undefined:eq(products.shop,shop!)));
    for(const {cert} of certs) {
      const days=Math.ceil((+cert.expiresAt-+now)/86400000);
      if (days>30 && !cert.revoked) continue;
      const state=cert.revoked?'Đã thu hồi':days<=0?'Hết hạn':'Sắp hết hạn';
      add('cert/'+cert.id+'/'+state,'OCOP','Kiểm duyệt',cert.certificate+' · '+state,'/khong-gian',days<=0||cert.revoked,[],moderator,permits('moderation:review'));
    }
    const violations=await db.select().from(sanctions).where(moderator?undefined:eq(sanctions.shop,shop!));
    for(const item of violations) add('sanction/'+item.id+'/'+item.state,'Kiểm duyệt','Kiểm duyệt',
      label(item.measure)+' · '+label(item.state),'/vi-pham',true,[],moderator && item.state==='appeal',permits('marketplace:administer'));
  }
  if (moderator) {
    const queue=await db.select().from(applications).where(eq(applications.state,role==='Admin'?'appeal':'pending'));
    for(const item of queue) add('review/'+item.id+'/'+item.state,'Kiểm duyệt','Kiểm duyệt',
      'Hồ sơ #'+item.id+' chờ duyệt','/kiem-duyet',+now-+item.created>=rules.review*3600000,[],true,
      permits(item.state==='appeal'?'marketplace:administer':'moderation:review'));
  }
  // Only enrich visible platform alerts. Shop and customer views never see platform staff.
  const keys=alerts.flatMap(a=>a.queueKey?[a.queueKey]:[]);
  if(keys.length) {
    const rows=await db.select({key:noticeAssignments.key,id:users.id})
      .from(noticeAssignments).innerJoin(users,and(eq(users.id,noticeAssignments.owner),
        eq(users.platform,noticeAssignments.role))).where(inArray(noticeAssignments.key,keys));
    const assigned=new Map(rows.map(r=>[r.key,r.id]));
    for(const alert of alerts) {
      const id=alert.queueKey && assigned.get(alert.queueKey);
      if(id) alert.people=[{id,label:(id===owner?'Tôi':'Nhân viên')+' · '+id.slice(0,8)}];
    }
  }
  const seen=new Set((await db.select().from(noticeReads).where(eq(noticeReads.owner,owner))).map(r=>r.key));
  return alerts.map(a=>({...a,read:seen.has(a.key)})).sort((a,b)=>Number(a.read)-Number(b.read)||a.priority.localeCompare(b.priority));
}

export async function markRead(db:DB, grant:Grant, owner:string, key:string) {
  requireThat((await inbox(db,grant,owner)).some(item=>item.key===key),'Thông báo không thuộc phạm vi.');
  await db.insert(noticeReads).values({owner,key}).onConflictDoNothing();
}
