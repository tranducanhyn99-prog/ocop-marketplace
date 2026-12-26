import { dispatch, timeline } from '../src/server/dispatch';
import { expect, it } from 'vitest';
import { desc,eq,sql } from 'drizzle-orm';
import { buyer,db,email } from './fixture';
import type { DB } from '../src/server/account';
import { checkoutPreview,confirmCheckout,listCheckouts,receiveDemoPayment } from '../src/server/checkout';
import { applications,customerAddresses,deliveryRoutes,events,inventoryLots,phoneChecks,productCertificates,products,productSkus,refunds,settlementItems,settlementPeriods,shops } from '../src/server/schema';
import { cancelOrder,changeOrderAddress,completeDeliveredOrders,completeRefund,confirmReceived,confirmSellerOrder,deliverOrder,fulfillOrder,listRefunds,openCase,recallLot,resolveCase,releaseOrderOcopHold,recordOcopContact,reviewOcopOrders,replyToOcopReview,sellerCaseResponse } from '../src/server/after-sales';
import { closeSettlement,monday,orderFinance,vietnamMidnight } from '../src/server/finance';

const hour = 3_600_000;
async function sample(two = false, expiry = false, method:'vietqr'|'cod' = 'vietqr', connection:DB = db) {
  const [seller,customer,stranger] = await Promise.all([buyer(email()),buyer(email()),buyer(email())]);
  const [app] = await connection.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
  const [shop] = await connection.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
  const addresses = await connection.insert(customerAddresses).values(['Gốc','Cùng giá','Khác giá'].map((address,i) => ({owner:customer.id,address,province:['46','48','01'][i],category:'Nhà riêng'}))).returning();
  await connection.insert(phoneChecks).values({owner:customer.id,phone:'0900000000',verifiedAt:new Date()});
  await connection.insert(deliveryRoutes).values(['46','48','01'].map((province,i) => ({shop:shop.id,province,service:'standard',hours:4,baseFee:i===2 ? 20000 : 0,feePerKg:0})));
  const items = [];
  for (const index of (two ? [0,1] : [0])) {
    const content = {name:`Mẫu ${index}`,category:index ? 'Đồ uống' as const : 'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await connection.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await connection.insert(productSkus).values({shop:shop.id,product:product.id,code:`SKU${index}`,price:index ? 320000 : 115000,grams:500,package:'Hộp'}).returning();
    const now = Date.now();
    const lots = await connection.insert(inventoryLots).values([1,2].map((n) => ({sku:sku.id,code:`LO${n}`,quantity:1,expiresAt:index ? null : new Date(now + (n === 1 ? 20 : 72)*hour)}))).returning();
    if (expiry && !index) await connection.insert(productCertificates).values({product:product.id,certificate:'TEST',stars:3,startsAt:new Date(now-hour),expiresAt:new Date(now+24*hour)});
    items.push({product,sku,lots});
  }
  const input = {address:addresses[0].id,province:'46',service:'standard' as const,lines:items.map(({sku},i) => ({sku:sku.id,quantity:i ? 1 : 2}))};
  const preview = await checkoutPreview(connection,customer.id,input);
  const payment = method === 'cod' ? {methods:Object.fromEntries(preview.groups.map(group => [group.key,method]))} : {common:method};
  await confirmCheckout(connection,customer.id,{...input,key:crypto.randomUUID(),accepted:preview.revision,...payment});
  if (method !== 'cod') {
    const [{payments:[pay]}] = await listCheckouts(connection,customer.id);
    await receiveDemoPayment(connection,customer.id,pay.id,pay.id,pay.amount);
  }
  const [{orders}] = await listCheckouts(connection,customer.id);
  return {shop,customer,stranger,addresses,items,order:orders.find(o => o.total===230000)!,other:orders.find(o => o.total===320000)};
}

it('rechecks address without rewriting a shared payment, and queues only the cancelled portion once',async () => {
  const s = await sample(true);
  await expect(changeOrderAddress(db,s.customer.id,s.order.id,s.addresses[2].id,'01')).rejects.toThrow(/hủy riêng/);
  await expect(changeOrderAddress(db,s.customer.id,s.order.id,s.addresses[2].id,'46')).rejects.toThrow(/tỉnh/i);
  await changeOrderAddress(db,s.customer.id,s.order.id,s.addresses[1].id,'48');
  await expect(changeOrderAddress(db,s.stranger.id,s.order.id,s.addresses[0].id,'46')).rejects.toThrow();
  await Promise.all([cancelOrder(db,s.customer.id,s.order.id),cancelOrder(db,s.customer.id,s.order.id)]);
  const [refund] = await listRefunds(db,s.order.id);
  expect(refund).toMatchObject({goods:230000,shipping:0,status:'pending'});
  await Promise.all([completeRefund(db,s.shop.id,refund.id),completeRefund(db,s.shop.id,refund.id)]);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:230000,status:'completed'}]);
  expect((await listCheckouts(db,s.customer.id))[0].orders.find(o => o.id===s.other!.id)).toMatchObject({captured:320000,status:'allocated'});
});

it('serializes customer cancellation with actual handover',async () => {
  const s = await sample();
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  const result = await Promise.allSettled([cancelOrder(db,s.customer.id,s.order.id),fulfillOrder(db,s.shop.id,s.order.id)]);
  expect(result.filter(r => r.status==='fulfilled')).toHaveLength(1);
});

it('recalls only the affected delivered lot and bounds cumulative partial refunds',async () => {
  const s = await sample();
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id);
  const trigger = () => recallLot(db,s.shop.id,s.items[0].lots[0].id,'Mẫu cảnh báo');
  expect(await trigger()).toMatchObject([{order:s.order.id,quantity:1}]);
  const [recall] = await trigger();
  await resolveCase(db,recall.id,'approve','Hoàn lô bị ảnh hưởng',0);
  await resolveCase(db,recall.id,'approve','Hoàn lô bị ảnh hưởng',0);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:115000}]);
  await expect(openCase(db,s.customer.id,s.order.id,s.items[0].sku.id,2,'Đổi trả',false)).rejects.toThrow();
});

it('blocks handover on OCOP expiry and cancels if replacement lots cannot make the ETA',async () => {
  const s = await sample(false,true);
  const now = new Date(Date.now()+17*3_600_000);
  await db.update(productCertificates).set({expiresAt:new Date(+now-1)}).where(eq(productCertificates.product,s.items[0].product.id));
  await reviewOcopOrders(db,now);
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await expect(fulfillOrder(db,s.shop.id,s.order.id,now)).rejects.toThrow(/OCOP/);
  expect(await replyToOcopReview(db,s.customer.id,s.order.id,true,now)).toBe('cancelled');
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:230000}]);
  expect((await timeline(db,s.order.id)).map(e=>e.kind)).toEqual(['ocop_waiting','ocop_unavailable']);
});

it('keeps an OCOP contact timeline at exact deadlines without duplicating events or touching the sibling order', async () => {
  const s = await sample(true,true);
  const start = new Date(Date.now()+hour);
  await db.update(productCertificates).set({expiresAt:start}).where(eq(productCertificates.product,s.items[0].product.id));
  const scan = async (hours:number, offset=0) => {
    const at = new Date(+start + hours*hour + offset);
    await reviewOcopOrders(db,at);
    await reviewOcopOrders(db,at);
  };
  const history = async () => (await timeline(db,s.order.id)).map(e => [e.kind,+e.at]);
  await scan(0);
  await scan(12,-1);
  expect(await history()).toEqual([['ocop_waiting',+start]]);
  await scan(12);
  await scan(24,-1);
  expect(await history()).toEqual([['ocop_waiting',+start],['ocop_reminder',+start+12*hour]]);
  await scan(24);
  await scan(48,-1);
  expect(await history()).toEqual([['ocop_waiting',+start],['ocop_reminder',+start+12*hour],['ocop_support',+start+24*hour]]);
  await scan(48);
  expect(await history()).toEqual([['ocop_waiting',+start],['ocop_reminder',+start+12*hour],['ocop_support',+start+24*hour],['ocop_timeout',+start+48*hour]]);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:230000}]);
  const [{orders}] = await listCheckouts(db,s.customer.id);
  expect(orders.find(o=>o.id===s.order.id)?.status).toBe('cancelled');
  expect(orders.find(o=>o.id===s.other!.id)).toMatchObject({status:'allocated',captured:320000});
  expect(await timeline(db,s.other!.id)).toEqual([]);
});

it.each([true,false])('handles both scan orders and the 48h boundary for choice %s', async proceed => {
  for (const offset of [-1,0,1]) for (const scanFirst of [false,true]) {
    const s = await sample(true,true), start = new Date(Date.now()+hour);
    await db.update(productCertificates).set({expiresAt:start}).where(eq(productCertificates.product,s.items[0].product.id));
    for (const h of [0,12,24]) await reviewOcopOrders(db,new Date(+start+h*hour));
    const at = new Date(+start+48*hour+offset);
    if (scanFirst) await reviewOcopOrders(db,at);
    if (scanFirst && offset >= 0) await expect(replyToOcopReview(db,s.customer.id,s.order.id,proceed,at)).rejects.toThrow();
    else expect(await replyToOcopReview(db,s.customer.id,s.order.id,proceed,at)).toBe('cancelled');
    await reviewOcopOrders(db,at);
    await reviewOcopOrders(db,at);
    expect((await timeline(db,s.order.id)).map(e=>e.kind)).toEqual(['ocop_waiting','ocop_reminder','ocop_support',offset >= 0 ? 'ocop_timeout' : proceed ? 'ocop_unavailable' : 'ocop_declined']);
    expect(await listRefunds(db,s.order.id)).toHaveLength(1);
    const [{orders}] = await listCheckouts(db,s.customer.id);
    expect(orders.find(o=>o.id===s.order.id)).toMatchObject({status:'cancelled',ocopStage:null});
    expect(orders.find(o=>o.id===s.other!.id)).toMatchObject({status:'allocated',captured:320000});
    expect(await timeline(db,s.other!.id)).toEqual([]);
  }
}, 30000);

it('records actual support contact only for an authorized platform support role and affected order', async () => {
  const s = await sample(true,true), start = new Date(Date.now()+hour);
  await db.update(productCertificates).set({expiresAt:start}).where(eq(productCertificates.product,s.items[0].product.id));
  await reviewOcopOrders(db,start);
  await reviewOcopOrders(db,new Date(+start+24*hour));
  const support = {role:'SupportStaff' as const,scope:{kind:'platform' as const}};
  await expect(recordOcopContact(db,{role:'Customer',scope:{kind:'self',id:s.stranger.id}},s.stranger.id,s.order.id,'Không liên lạc được')).rejects.toThrow();
  await expect(recordOcopContact(db,support,s.stranger.id,s.other!.id,'Không liên lạc được')).rejects.toThrow();
  await recordOcopContact(db,support,s.stranger.id,s.order.id,'Không liên lạc được');
  expect(await db.select().from(events).where(eq(events.target,`order/${s.order.id}/ocop-contact`))).toMatchObject([{actor:s.stranger.id,role:'SupportStaff',after:'contacted',reason:'Không liên lạc được'}]);
  expect(await timeline(db,s.other!.id)).toEqual([]);
});

it('accepts an OCOP continuation only when there is a safe replacement and the original promise still holds',async () => {
  const s = await sample(false,true), item = s.items[0];
  const now = new Date(Date.now()+3_600_000);
  await db.update(productCertificates).set({expiresAt:new Date(+now-1)}).where(eq(productCertificates.product,item.product.id));
  await db.update(inventoryLots).set({isolated:true}).where(eq(inventoryLots.id,item.lots[0].id));
  await db.insert(inventoryLots).values({sku:item.sku.id,code:'LO-THAY-THE',quantity:1});
  await db.update(deliveryRoutes).set({hours:1}).where(eq(deliveryRoutes.shop,s.shop.id));
  await reviewOcopOrders(db,now);
  expect(await replyToOcopReview(db,s.customer.id,s.order.id,true,now)).toBe('accepted');
  expect(await listRefunds(db,s.order.id)).toEqual([]);
  await reviewOcopOrders(db,new Date(+now+49*hour));
  expect((await timeline(db,s.order.id)).map(e=>e.kind)).toEqual(['ocop_waiting','ocop_accepted']);
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id,now);
  expect((await listCheckouts(db,s.customer.id))[0].orders[0]).toMatchObject({status:'shipped',ocopStage:'accepted'});
});

it('blocks delivery when a shipped order’s OCOP is revoked, but not when it merely expires',async () => {
  const s = await sample(false,true);
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  const certificate = eq(productCertificates.product,s.items[0].product.id);
  await db.update(productCertificates).set({revoked:true}).where(certificate);
  await expect(deliverOrder(db,s.shop.id,s.order.id)).rejects.toThrow(/OCOP/);
  const expired = await sample(false,true);
  await confirmSellerOrder(db,expired.shop.id,expired.order.id);
  await fulfillOrder(db,expired.shop.id,expired.order.id);
  await db.update(productCertificates).set({expiresAt:new Date()}).where(eq(productCertificates.product,expired.items[0].product.id));
  const afterExpiry = new Date(Date.now()+hour);
  await reviewOcopOrders(db,afterExpiry);
  expect((await timeline(db,expired.order.id)).map(e=>e.kind)).toEqual(['ocop_shipping_notice']);
  await deliverOrder(db,expired.shop.id,expired.order.id,afterExpiry);
  await confirmReceived(db,expired.customer.id,expired.order.id,afterExpiry);
  expect((await listCheckouts(db,expired.customer.id))[0].orders[0].status).toBe('completed');
});

it('holds manual and automatic completion for revoked OCOP even before incident review',async () => {
  const s = await sample(true,true), deliveredAt = new Date();
  for (const order of [s.order,s.other!]) {
    await confirmSellerOrder(db,s.shop.id,order.id);
    await fulfillOrder(db,s.shop.id,order.id);
    await deliverOrder(db,s.shop.id,order.id,deliveredAt);
  }
  await db.update(productCertificates).set({revoked:true}).where(eq(productCertificates.product,s.items[0].product.id));
  await expect(confirmReceived(db,s.customer.id,s.order.id)).rejects.toThrow(/OCOP/);
  await completeDeliveredOrders(db,new Date(+deliveredAt+73*hour));
  await reviewOcopOrders(db);
  const [{orders}] = await listCheckouts(db,s.customer.id);
  expect(orders.find(o => o.id === s.order.id)).toMatchObject({status:'delivered',completedAt:null,ocopStage:'admin'});
  expect(orders.find(o => o.id === s.other!.id)).toMatchObject({status:'completed'});
});

it('holds completed revoked OCOP out of settlement until Admin releases it',async () => {
  const actor = await buyer(email(),'Admin');
  const rollback = new Error('Do not persist global settlement periods from this test');
  await expect(db.transaction(async tx => {
    await tx.execute(sql`lock table ${settlementPeriods} in share row exclusive mode`);
    const s = await sample(true,true,'vietqr',tx);
    for (const order of [s.order,s.other!]) {
      await confirmSellerOrder(tx,s.shop.id,order.id);
      await fulfillOrder(tx,s.shop.id,order.id);
      await deliverOrder(tx,s.shop.id,order.id);
      await confirmReceived(tx,s.customer.id,order.id);
    }
    await tx.update(productCertificates).set({revoked:true}).where(eq(productCertificates.product,s.items[0].product.id));
    const rows = await orderFinance(tx,s.shop.id);
    expect(rows.find(row => row.order.id === s.order.id)).toMatchObject({blocked:true,readiness:'Tạm giữ OCOP'});
    expect(rows.find(row => row.order.id === s.other!.id)).toMatchObject({readiness:'Đủ điều kiện'});
    const [last] = await tx.select().from(settlementPeriods).orderBy(desc(settlementPeriods.cutoff)).limit(1);
    const now = new Date(Math.max(Date.now(),last ? +new Date(last.cutoff) : 0)+8*24*hour);
    const payouts = await closeSettlement(tx,now);
    expect(payouts.find(row => row.shop === s.shop.id)).toMatchObject({paid:310400});
    expect(await tx.select().from(settlementItems).where(eq(settlementItems.shop,s.shop.id))).toMatchObject([{order:s.other!.id,net:310400}]);

    await reviewOcopOrders(tx);
    expect((await listCheckouts(tx,s.customer.id))[0].orders.find(o => o.id === s.order.id)).toMatchObject({status:'completed',ocopStage:'admin'});
    await releaseOrderOcopHold(tx,{role:'Admin',scope:{kind:'platform'}},actor.id,s.order.id,'released','Đã xem xét đơn đã giao');
    const nextPayouts = await closeSettlement(tx,new Date(+now+7*24*hour));
    expect(nextPayouts.find(row => row.shop === s.shop.id)).toMatchObject({paid:223100});
    expect(await tx.select().from(settlementItems).where(eq(settlementItems.order,s.order.id))).toMatchObject([{net:223100}]);
    throw rollback;
  })).rejects.toBe(rollback);
});

it('lets only Admin release the reviewed delivered order, with an audit reason and no refund',async () => {
  const s = await sample(false,true), item = s.items[0];
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id);
  await db.insert(inventoryLots).values({sku:item.sku.id,code:'LO-KHAC',quantity:2});
  const input = {address:s.addresses[0].id,province:'46',service:'standard' as const,lines:[{sku:item.sku.id,quantity:2}]};
  const preview = await checkoutPreview(db,s.customer.id,input);
  const placed = await confirmCheckout(db,s.customer.id,{...input,key:crypto.randomUUID(),accepted:preview.revision,common:'vietqr'});
  expect(placed.ok).toBe(true);
  if (!placed.ok) throw Error('Could not place sibling order');
  const sibling = (await listCheckouts(db,s.customer.id)).find(batch => batch.id === placed.id)!;
  const [other] = sibling.orders, [payment] = sibling.payments;
  await receiveDemoPayment(db,s.customer.id,payment.id,payment.id,payment.amount);
  await confirmSellerOrder(db,s.shop.id,other.id);
  await fulfillOrder(db,s.shop.id,other.id);
  const [cert] = await db.update(productCertificates).set({revoked:true}).where(eq(productCertificates.product,item.product.id)).returning();
  await reviewOcopOrders(db);
  const actor = await buyer(email(),'Admin');
  const platform = {kind:'platform'} as const, grant = {role:'Admin',scope:platform} as const;
  const reason = 'Đã đối chiếu hàng giao trước thời điểm thu hồi';
  await expect(releaseOrderOcopHold(db,{role:'SupportStaff',scope:platform},s.stranger.id,s.order.id,'released',reason)).rejects.toThrow();
  await expect(releaseOrderOcopHold(db,grant,actor.id,s.order.id,'released',' ')).rejects.toThrow(/lý do/i);
  await expect(releaseOrderOcopHold(db,grant,actor.id,other.id,'released',reason)).rejects.toThrow(/trạng thái/);
  const release = () => releaseOrderOcopHold(db,grant,actor.id,s.order.id,'released',reason);
  await Promise.all([release(),release()]);
  await confirmReceived(db,s.customer.id,s.order.id);
  await expect(deliverOrder(db,s.shop.id,other.id)).rejects.toThrow(/OCOP/);
  const finance = await orderFinance(db,s.shop.id);
  expect(finance.find(row => row.order.id === s.order.id)).toMatchObject({readiness:'Đủ điều kiện'});
  expect(finance.find(row => row.order.id === other.id)).toMatchObject({blocked:true});
  expect(await db.select().from(events).where(eq(events.target,`order/${s.order.id}/ocop/${cert.id}`)))
    .toMatchObject([{actor:actor.id,role:'Admin',before:'admin',after:'released',reason}]);
  expect(await listRefunds(db,s.order.id)).toEqual([]);
});

it('resumes a shipped OCOP order only after an audited Admin decision to continue delivery',async () => {
  const s = await sample(false,true), notShipped = await sample(false,true);
  const actor = await buyer(email(),'Admin');
  const platform = {kind:'platform'} as const, grant = {role:'Admin',scope:platform} as const;
  const reason = 'Đã kiểm tra lý do thu hồi; cho phép tiếp tục giao';
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await confirmSellerOrder(db,notShipped.shop.id,notShipped.order.id);
  const [cert] = await db.update(productCertificates).set({revoked:true}).where(eq(productCertificates.product,s.items[0].product.id)).returning();
  await db.update(productCertificates).set({revoked:true}).where(eq(productCertificates.product,notShipped.items[0].product.id));
  await reviewOcopOrders(db);
  const order = async () => (await listCheckouts(db,s.customer.id))[0].orders[0];
  expect(await order()).toMatchObject({status:'shipped',ocopStage:'admin'});
  await expect(deliverOrder(db,s.shop.id,s.order.id)).rejects.toThrow(/OCOP/);
  expect((await orderFinance(db,s.shop.id))[0]).toMatchObject({blocked:true,readiness:'Tạm giữ OCOP'});
  await expect(releaseOrderOcopHold(db,{role:'SupportStaff',scope:platform},s.stranger.id,s.order.id,'continue_delivery',reason)).rejects.toThrow(/quản trị viên/);
  await expect(releaseOrderOcopHold(db,grant,actor.id,s.order.id,'continue_delivery',' ')).rejects.toThrow(/lý do/i);
  await expect(releaseOrderOcopHold(db,grant,actor.id,notShipped.order.id,'continue_delivery',reason)).rejects.toThrow(/trạng thái/);
  await expect(fulfillOrder(db,notShipped.shop.id,notShipped.order.id)).rejects.toThrow(/OCOP/);

  const release = () => releaseOrderOcopHold(db,grant,actor.id,s.order.id,'continue_delivery',reason);
  await Promise.all([release(),release()]);
  await reviewOcopOrders(db);
  expect(await order()).toMatchObject({status:'shipped',ocopStage:null});
  expect((await orderFinance(db,s.shop.id))[0]).toMatchObject({readiness:'Chưa hoàn thành'});
  const deliveredAt = new Date();
  await deliverOrder(db,s.shop.id,s.order.id,deliveredAt);
  await completeDeliveredOrders(db,new Date(+deliveredAt+73*hour));
  expect(await order()).toMatchObject({status:'completed',ocopStage:null});
  expect((await orderFinance(db,s.shop.id))[0]).toMatchObject({blocked:false,readiness:'Đủ điều kiện'});
  expect(await db.select().from(events).where(eq(events.target,`order/${s.order.id}/ocop/${cert.id}`)))
    .toMatchObject([{actor:actor.id,role:'Admin',before:'admin',after:'continue_delivery',reason}]);
  expect(await listRefunds(db,s.order.id)).toEqual([]);
});

it('returns the one unit delivered after one of two ordered units was removed before handover',async () => {
  const s = await sample();
  const {sku,lots} = s.items[0];
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  const [entry] = await recallLot(db,s.shop.id,lots[0].id,'Chặn lô trước bàn giao');
  await expect(fulfillOrder(db,s.shop.id,s.order.id)).rejects.toThrow(/thu hồi/);
  await resolveCase(db,entry.id,'approve','Hoàn đúng lô bị ảnh hưởng',0);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id);
  await expect(openCase(db,s.customer.id,s.order.id,sku.id,2,'Vượt số đã giao',false)).rejects.toThrow(/vượt/);
  const returned = await openCase(db,s.customer.id,s.order.id,sku.id,1,'Đổi trả đơn vị đã giao',false);
  await sellerCaseResponse(db,s.shop.id,returned.id,'Đồng ý tiếp nhận');
  await resolveCase(db,returned.id,'approve','Hoàn đơn vị đã giao',0);
  await expect(openCase(db,s.customer.id,s.order.id,sku.id,1,'Không còn đơn vị có thể trả',false)).rejects.toThrow(/vượt/);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:115000},{goods:115000}]);
  expect((await db.select().from(inventoryLots).where(eq(inventoryLots.id,lots[0].id)))[0].quantity).toBe(1);
});

it.each(['delivered','completed'] as const)('records late COD on a %s order once without changing delivery state',async status => {
  const s = await sample(false,false,'cod');
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  const deliveredAt = new Date(), completedAt = status === 'completed' ? new Date(+deliveredAt+hour) : null;
  await deliverOrder(db,s.shop.id,s.order.id,deliveredAt);
  if (completedAt) await confirmReceived(db,s.customer.id,s.order.id,completedAt);
  const order = async () => (await listCheckouts(db,s.customer.id))[0].orders[0];
  expect(await order()).toMatchObject({status,deliveredAt,completedAt,captured:0});
  const at = new Date(+deliveredAt+2*hour);
  await expect(deliverOrder(db,s.stranger.id,s.order.id,at,s.order.total)).rejects.toThrow(/gian hàng/);
  await expect(deliverOrder(db,s.shop.id,s.order.id,at,s.order.total-1)).rejects.toThrow(/COD/);
  expect(await order()).toMatchObject({captured:0});
  const confirmCod = () => deliverOrder(db,s.shop.id,s.order.id,at,s.order.total);
  await Promise.all([confirmCod(),confirmCod()]);
  await deliverOrder(db,s.shop.id,s.order.id,new Date(+at+hour),s.order.total);
  expect(await order()).toMatchObject({status,deliveredAt,completedAt,captured:s.order.total,codCapturedAt:at});
  if (completedAt) {
    expect((await orderFinance(db,s.shop.id,at))[0].readiness).not.toBe('Đủ điều kiện');
    expect((await orderFinance(db,s.shop.id,new Date(+at+1)))[0].readiness).toBe('Đủ điều kiện');
  }
  expect(await listRefunds(db,s.order.id)).toEqual([]);
});

it('requires verified COD refund information and records one completion on retry',async () => {
  const s = await sample(false,false,'cod');
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id,undefined,230000);
  const entry = await openCase(db,s.customer.id,s.order.id,s.items[0].sku.id,1,'Trả một hộp',false);
  await sellerCaseResponse(db,s.shop.id,entry.id,'Đồng ý');
  await resolveCase(db,entry.id,'approve','Hoàn một hộp',0);
  const [refund] = await listRefunds(db,s.order.id);
  await db.update(phoneChecks).set({verifiedAt:null}).where(eq(phoneChecks.owner,s.customer.id));
  await expect(completeRefund(db,s.shop.id,refund.id,undefined,'DEMO-REFUND')).rejects.toThrow(/xác minh/);
  await db.update(phoneChecks).set({verifiedAt:new Date()}).where(eq(phoneChecks.owner,s.customer.id));
  await expect(completeRefund(db,s.shop.id,refund.id,undefined,'invalid')).rejects.toThrow(/xác minh/);
  expect((await listRefunds(db,s.order.id))[0].status).toBe('pending');
  await Promise.all([completeRefund(db,s.shop.id,refund.id,s.customer.id,'DEMO-REFUND'),completeRefund(db,s.shop.id,refund.id,s.customer.id,'DEMO-REFUND')]);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:115000,shipping:0,status:'completed'}]);
  expect(await db.select().from(events).where(eq(events.target,`refund/${refund.id}`))).toHaveLength(1);
});

it('settles late COD only after the one approved partial refund completes',async () => {
  const rollback = new Error('Do not persist global settlement periods from this test');
  await expect(db.transaction(async tx => {
    await tx.execute(sql`lock table ${settlementPeriods} in share row exclusive mode`);
    const s = await sample(false,false,'cod',tx);
    await confirmSellerOrder(tx,s.shop.id,s.order.id);
    await fulfillOrder(tx,s.shop.id,s.order.id);
    await deliverOrder(tx,s.shop.id,s.order.id);
    const entry = await openCase(tx,s.customer.id,s.order.id,s.items[0].sku.id,1,'Trả lại một hộp',false);
    const reason = 'Đã duyệt hoàn một hộp';
    await sellerCaseResponse(tx,s.shop.id,entry.id,'Đồng ý tiếp nhận');
    await resolveCase(tx,entry.id,'approve',reason,0);
    await confirmReceived(tx,s.customer.id,s.order.id);
    expect(await listRefunds(tx,s.order.id)).toEqual([]);
    expect((await orderFinance(tx,s.shop.id))[0]).toMatchObject({blocked:true,readiness:'Tạm giữ hậu mãi'});

    const capturedAt = new Date();
    await dispatch(tx,s.shop.id,s.order.id,'cod',crypto.randomUUID(),capturedAt,230000);
    await dispatch(tx,s.shop.id,s.order.id,'cod',crypto.randomUUID(),new Date(+capturedAt+hour),230000);
    const queued = await listRefunds(tx,s.order.id);
    expect(queued).toMatchObject([{case:entry.id,method:'cod',goods:115000,shipping:0,status:'pending',reason}]);
    expect((await orderFinance(tx,s.shop.id))[0]).toMatchObject({blocked:true,readiness:'Tạm giữ hậu mãi',order:{status:'completed',codCapturedAt:capturedAt}});
    const [last] = await tx.select().from(settlementPeriods).orderBy(desc(settlementPeriods.cutoff)).limit(1);
    const firstRun = new Date(Math.max(+capturedAt,last ? +new Date(last.cutoff) : 0)+8*24*hour);
    expect((await closeSettlement(tx,firstRun)).find(row => row.shop === s.shop.id)).toBeUndefined();
    expect(await tx.select().from(settlementItems).where(eq(settlementItems.order,s.order.id))).toEqual([]);

    await completeRefund(tx,s.shop.id,queued[0].id,undefined,'DEMO-COD-REFUND');
    const cutoff = vietnamMidnight(monday(firstRun));
    // Simulate the refund posting after the first period's cutoff.
    await tx.update(refunds).set({completedAt:new Date(+cutoff+hour)}).where(eq(refunds.id,queued[0].id));
    expect((await orderFinance(tx,s.shop.id,cutoff))[0]).toMatchObject({blocked:true,readiness:'Tạm giữ hậu mãi'});
    expect((await orderFinance(tx,s.shop.id))[0]).toMatchObject({blocked:false,sold:115000,commission:3450,net:111550,readiness:'Đủ điều kiện'});
    const nextRun = new Date(+firstRun+7*24*hour);
    for (let i=0;i<2;i++) expect((await closeSettlement(tx,nextRun)).find(row => row.shop === s.shop.id)).toMatchObject({paid:111550});
    expect(await tx.select().from(settlementItems).where(eq(settlementItems.order,s.order.id))).toMatchObject([{goods:115000,commission:3450,net:111550}]);
    throw rollback;
  })).rejects.toBe(rollback);
});

it('tracks two shipments from one cooperative independently on replay',async()=>{
  const s=await sample(true);
  const first=s.order.id, second=s.other!.id;
  for(const id of [first,second]) {
    await dispatch(db,s.shop.id,id,'confirm','confirm');
    await dispatch(db,s.shop.id,id,'ship','ship');
  }
  const now=Date.now();
  const deliver=(id:string,delay:number)=>dispatch(db,s.shop.id,id,'deliver','deliver',new Date(now+delay*hour));
  await deliver(first,1);
  await deliver(first,2);
  const read=async()=> (await listCheckouts(db,s.customer.id))[0].orders;
  expect((await read()).find(o=>o.id===second)?.status).toBe('shipped');
  await deliver(second,3);
  const orders=await read();
  expect(orders.find(o=>o.id===first)?.deliveredAt).toEqual(new Date(now+hour));
  expect(orders.find(o=>o.id===second)?.deliveredAt).toEqual(new Date(now+3*hour));
});

it('routes a post-deadline safety report even when the purchase certificate has expired',async()=>{
  const s=await sample(false,true);
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id);
  await confirmReceived(db,s.customer.id,s.order.id);
  const later=new Date(Date.now()+72*hour);
  const entry=await openCase(db,s.customer.id,s.order.id,s.items[0].sku.id,1,'Cảnh báo an toàn',true,undefined,later);
  expect(entry).toMatchObject({kind:'safety',status:'support',quantity:1});
  expect((await orderFinance(db,s.shop.id))[0].blocked).toBe(true);
  await resolveCase(db,entry.id,'escalate','Chuyển quản trị',0);
  await expect(resolveCase(db,entry.id,'approve','Thiếu quyền',0)).rejects.toThrow();
  await resolveCase(db,entry.id,'approve','Hoàn phần bị ảnh hưởng',0,true);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:115000}]);
});

it('preserves seller, support and admin decisions after a partial refund', async () => {
  const s = await sample();
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id);
  await deliverOrder(db,s.shop.id,s.order.id);
  await confirmReceived(db,s.customer.id,s.order.id);
  const entry = await openCase(db,s.customer.id,s.order.id,s.items[0].sku.id,1,'Đề nghị trả một hộp',false);
  const seller = { actor:s.shop.owner, role:'Seller' } as const;
  const support = { actor:(await buyer(email())).id, role:'SupportStaff' } as const;
  const admin = { actor:(await buyer(email())).id, role:'Admin' } as const;
  await expect(sellerCaseResponse(db,crypto.randomUUID(),entry.id,'Gian hàng khác',seller)).rejects.toThrow();
  await sellerCaseResponse(db,s.shop.id,entry.id,'Cần xem lại bằng chứng',seller);
  await resolveCase(db,entry.id,'escalate','Hai bên chưa thống nhất',0,false,support);
  await expect(resolveCase(db,entry.id,'approve','Thiếu quyền phân xử',0,false,support)).rejects.toThrow();
  const approve = () => resolveCase(db,entry.id,'approve','Chấp nhận trả một hộp',0,true,admin);
  await Promise.all([approve(),approve()]);
  const history = await db.select().from(events).where(eq(events.target,`case/${entry.id}`)).orderBy(events.id);
  expect(history).toMatchObject([
    {...seller,before:'open',after:'support',reason:'Cần xem lại bằng chứng'},
    {...support,before:'support',after:'admin',reason:'Hai bên chưa thống nhất'},
    {...admin,before:'admin',after:'approved',reason:'Chấp nhận trả một hộp'},
  ]);
  expect(history.every(event=>event.at instanceof Date)).toBe(true);
  expect(await listRefunds(db,s.order.id)).toMatchObject([{case:entry.id,goods:115000,shipping:0}]);
});
