import { expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { recallLot } from '../src/server/after-sales';
import { buyer, db, email } from './fixture';
import { applications, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, shops } from '../src/server/schema';
import { acceptCod, checkoutLotBalances, checkoutPreview, listPaymentReviews, confirmCheckout, expireCheckout, listCheckouts, receiveDemoPayment } from '../src/server/checkout';

async function scenario(stocks = [5]) {
  const seller = await buyer(email());
  const customers = await Promise.all([buyer(email()), buyer(email())]);
  const [application] = await db.insert(applications).values({ owner:seller.id, state:'approved', profile:{}, files:{} }).returning();
  const [shop] = await db.insert(shops).values({ owner:seller.id, application:application.id, registration:crypto.randomUUID(), activatedAt:new Date() }).returning();
  const skus:string[] = [];
  for (const [index, quantity] of stocks.entries()) {
    const content = { name:`Hàng ${index}`, category:index ? 'Đồ uống' as const : 'Nông sản' as const, tags:'', origin:'Huế', storage:'Khô', ingredients:'Mẫu', process:'Mẫu', season:'Đang vào mùa' as const, photo:'' as const };
    const [product] = await db.insert(products).values({ shop:shop.id, producer:seller.id, draft:content, published:content }).returning();
    const [sku] = await db.insert(productSkus).values({ product:product.id, shop:shop.id, code:`SP${index}`, price:index ? 320000 : 230000, grams:500, package:'Hộp' }).returning();
    await db.insert(inventoryLots).values({ sku:sku.id, code:`LO${index}`, quantity });
    skus.push(sku.id);
  }
  await db.insert(deliveryRoutes).values({ shop:shop.id, province:'46', service:'standard', hours:6, baseFee:0, feePerKg:0 });
  const addresses = await db.insert(customerAddresses).values(customers.map(({id}) => ({ owner:id, address:'Địa chỉ mô phỏng, Huế', province:'46', category:'Nhà riêng' }))).returning();
  await db.insert(phoneChecks).values(customers.map(({id}) => ({ owner:id, phone:'0900000000', verifiedAt:new Date() })));
  return { customers, skus, shop:shop.id, input:(buyerIndex:number, quantity:number) => ({ address:addresses.find(a => a.owner === customers[buyerIndex].id)!.id, province:'46', service:'standard' as const, lines:skus.map(sku => ({ sku, quantity })) }) };
}

it('only one concurrent checkout can hold four out of five and replay does not reserve again', async () => {
  const s = await scenario();
  const results = await Promise.all(s.customers.map(async ({ id }, i) => {
    const input = s.input(i,4);
    const preview = await checkoutPreview(db,id,input);
    const request = { ...input, accepted:preview.revision, key:crypto.randomUUID(), common:'vietqr' as const };
    return { id, request, result:await confirmCheckout(db,id,request) };
  }));
  const winner = results.find(x => x.result.ok)!;
  const loser = results.find(x => !x.result.ok)!;
  expect(winner.result.ok).toBe(true);
  expect(loser.result).toMatchObject({ok:false, preview:{blocked:[{available:1}]}});
  expect(await confirmCheckout(db,winner.id,winner.request)).toEqual(winner.result);
  expect(await listCheckouts(db,loser.id)).toHaveLength(0);
  await expect(confirmCheckout(db,winner.id,{...winner.request,common:'sandbox'})).rejects.toThrow();
});

it('separates fresh and ambient orders, reconciles a common receipt once, and never double subtracts stock', async () => {
  const s = await scenario([5,5]), account = s.customers[0].id, input = s.input(0,1);
  const preview = await checkoutPreview(db,account,input);
  expect(preview.groups.map(g => g.total).sort()).toEqual([230000,320000]);
  const order = await confirmCheckout(db,account,{...input, accepted:preview.revision, key:crypto.randomUUID(), common:'vietqr'});
  if (!order.ok) throw new Error('Checkout failed');
  const [batch] = await listCheckouts(db,account);
  const [payment] = batch.payments;
  await expect(receiveDemoPayment(db,s.customers[1].id,payment.id,payment.id,550000)).rejects.toThrow();
  await expect(receiveDemoPayment(db,account,payment.id,payment.id,550001)).rejects.toThrow();
  await expect(receiveDemoPayment(db,account,payment.id,crypto.randomUUID(),550000)).rejects.toThrow();
  await Promise.all([receiveDemoPayment(db,account,payment.id,payment.id,550000),receiveDemoPayment(db,account,payment.id,payment.id,550000)]);
  expect((await listCheckouts(db,account))[0].orders.map(o => o.captured).sort()).toEqual([230000,320000]);
  expect((await checkoutPreview(db,s.customers[1].id,s.input(1,5))).blocked.map(b => b.available)).toEqual([4,4]);
});

it('does not reopen an expired order even if the receipt says payment occurred just before expiry', async () => {
  const s = await scenario([5,5]), account = s.customers[0].id, input = s.input(0,1);
  const now = new Date('2026-01-01T00:00:00Z');
  const preview = await checkoutPreview(db,account,input,now);
  const methods = Object.fromEntries(preview.groups.map(g => [g.key,g.total === 230000 ? 'sandbox' as const : 'cod' as const]));
  expect(await confirmCheckout(db,account,{...input, accepted:preview.revision, key:crypto.randomUUID(), methods},now)).toMatchObject({ok:true});
  const [batch] = await listCheckouts(db,account);
  const [payment] = batch.payments;
  const at = new Date(payment.expiresAt);
  await expireCheckout(db, new Date(+at - 1));
  expect((await listCheckouts(db,account))[0].orders.some(o => o.status === 'held_online')).toBe(true);
  await expireCheckout(db, at);
  await receiveDemoPayment(db,account,payment.id,payment.id,230000,new Date(+at - 1),new Date(+at + 1));
  await expireCheckout(db,new Date(+at + 1000));
  expect((await listCheckouts(db,account))[0].orders.map(o => [o.total,o.status,o.captured,o.reviewAmount]).sort()).toEqual([[230000,'expired',0,230000],[320000,'held_cod',0,0]]);
  expect(await listPaymentReviews(db,s.shop)).toEqual([expect.objectContaining({reviewAmount:230000})]);
  expect(await listPaymentReviews(db,crypto.randomUUID())).toEqual([]);
  const cod = (await listCheckouts(db,account))[0].orders.find(o => o.status === 'held_cod')!;
  await expect(acceptCod(db,crypto.randomUUID(),cod.id)).rejects.toThrow();
  await acceptCod(db,s.shop,cod.id);
  expect((await listCheckouts(db,account))[0].orders.find(o => o.id === cod.id)).toMatchObject({status:'allocated',captured:0});
  expect((await checkoutLotBalances(db,s.skus[1]))[0]).toMatchObject({physical:5,reserved:1,quantity:4});
  await expect(checkoutPreview(db, account, {...input, address:s.input(1,1).address})).rejects.toThrow();
  await expect(checkoutPreview(db, account, {...input, province:'01'})).rejects.toThrow(/tỉnh/i);
  await db.update(productSkus).set({price:350000}).where(eq(productSkus.id,s.skus[1]));
  expect(await confirmCheckout(db,account,{...input, accepted:preview.revision, key:crypto.randomUUID(), methods},now)).toMatchObject({ok:false});
});

it('treats a receipt exactly at the expiry deadline as late without waiting for the expiry command', async () => {
  const s = await scenario(), account = s.customers[0].id, input = s.input(0,1);
  const preview = await checkoutPreview(db,account,input);
  expect(await confirmCheckout(db,account,{...input,accepted:preview.revision,key:crypto.randomUUID(),common:'sandbox'})).toMatchObject({ok:true});
  const [{payments:[payment]}] = await listCheckouts(db,account);
  const at = new Date(payment.expiresAt);
  await receiveDemoPayment(db,account,payment.id,payment.id,230000,at);
  const [{orders:[order]}] = await listCheckouts(db,account);
  expect(order).toMatchObject({status:'expired',captured:0,reviewAmount:230000});
  expect((await checkoutLotBalances(db,s.skus[0]))[0].quantity).toBe(5);
});

it('routes a receipt to review if recall removed only part of an online order’s hold',async () => {
  const s = await scenario([2]), account=s.customers[0].id, input=s.input(0,4);
  const [first] = await db.select().from(inventoryLots).where(eq(inventoryLots.sku,s.skus[0]));
  await db.update(inventoryLots).set({expiresAt:new Date(Date.now()+24*3_600_000)}).where(eq(inventoryLots.id,first.id));
  await db.insert(inventoryLots).values({sku:s.skus[0],code:'SAFE',quantity:3});
  const preview = await checkoutPreview(db,account,input);
  expect(await confirmCheckout(db,account,{...input,accepted:preview.revision,key:crypto.randomUUID(),common:'vietqr'})).toMatchObject({ok:true});
  const [{payments:[payment]}] = await listCheckouts(db,account);
  expect(await recallLot(db,s.shop,first.id,'Mẫu thu hồi trước khi có kết quả thanh toán')).toMatchObject([{quantity:2,status:'support'}]);
  await receiveDemoPayment(db,account,payment.id,payment.id,920000);
  const [{orders:[order]}] = await listCheckouts(db,account);
  expect(order).toMatchObject({status:'expired',captured:0,reviewAmount:920000});
});
