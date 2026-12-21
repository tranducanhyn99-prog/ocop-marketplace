import { expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { buyer,db,email } from './fixture';
import { checkoutPreview,confirmCheckout,listCheckouts,receiveDemoPayment } from '../src/server/checkout';
import { applications,customerAddresses,deliveryRoutes,inventoryLots,phoneChecks,productCertificates,products,productSkus,shops } from '../src/server/schema';
import { cancelOrder,changeOrderAddress,confirmSellerOrder,deliverOrder,fulfillOrder,listRefunds,openCase,recallLot,resolveCase,reviewOcopOrders,replyToOcopReview,completeRefund } from '../src/server/after-sales';

async function sample(two = false, expiry = false) {
  const [seller,customer,stranger] = await Promise.all([buyer(email()),buyer(email()),buyer(email())]);
  const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
  const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
  const addresses = await db.insert(customerAddresses).values(['Gốc','Cùng giá','Khác giá'].map((address,i) => ({owner:customer.id,address,province:['46','48','01'][i],category:'Nhà riêng'}))).returning();
  await db.insert(phoneChecks).values({owner:customer.id,phone:'0900000000',verifiedAt:new Date()});
  await db.insert(deliveryRoutes).values(['46','48','01'].map((province,i) => ({shop:shop.id,province,service:'standard',hours:4,baseFee:i===2 ? 20000 : 0,feePerKg:0})));
  const items = [];
  for (const index of (two ? [0,1] : [0])) {
    const content = {name:`Mẫu ${index}`,category:index ? 'Đồ uống' as const : 'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:`SKU${index}`,price:index ? 320000 : 115000,grams:500,package:'Hộp'}).returning();
    const now = Date.now();
    const lots = await db.insert(inventoryLots).values([1,2].map((n) => ({sku:sku.id,code:`LO${n}`,quantity:1,expiresAt:index ? null : new Date(now + (n === 1 ? 20 : 72)*3_600_000)}))).returning();
    if (expiry && !index) await db.insert(productCertificates).values({product:product.id,certificate:'TEST',stars:3,startsAt:new Date(now-1000),expiresAt:new Date(now+86_400_000)});
    items.push({product,sku,lots});
  }
  const input = {address:addresses[0].id,province:'46',service:'standard' as const,lines:items.map(({sku},i) => ({sku:sku.id,quantity:i ? 1 : 2}))};
  const preview = await checkoutPreview(db,customer.id,input);
  await confirmCheckout(db,customer.id,{...input,key:crypto.randomUUID(),accepted:preview.revision,common:'vietqr'});
  const [batch] = await listCheckouts(db,customer.id);
  const [pay] = batch.payments;
  await receiveDemoPayment(db,customer.id,pay.id,pay.id,pay.amount);
  const [{orders}] = await listCheckouts(db,customer.id);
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
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  await fulfillOrder(db,s.shop.id,s.order.id,now);
  expect((await listCheckouts(db,s.customer.id))[0].orders[0]).toMatchObject({status:'shipped',ocopStage:'accepted'});
});

it('blocks an unresolved pre-handover recall, then ships only the unaffected quantity',async () => {
  const s = await sample();
  await confirmSellerOrder(db,s.shop.id,s.order.id);
  const [entry] = await recallLot(db,s.shop.id,s.items[0].lots[0].id,'Chặn lô trước bàn giao');
  await expect(fulfillOrder(db,s.shop.id,s.order.id)).rejects.toThrow(/thu hồi/);
  await resolveCase(db,entry.id,'approve','Hoàn đúng lô bị ảnh hưởng',0);
  await fulfillOrder(db,s.shop.id,s.order.id);
  expect((await listCheckouts(db,s.customer.id))[0].orders[0].status).toBe('shipped');
  expect(await listRefunds(db,s.order.id)).toMatchObject([{goods:115000}]);
  expect((await db.select().from(inventoryLots).where(eq(inventoryLots.id,s.items[0].lots[0].id)))[0].quantity).toBe(1);
});
