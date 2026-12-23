import { expect, test, request } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { dispatch } from '../../src/server/dispatch';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { applications, checkoutHolds, checkoutOrders, checkoutPayments, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, refunds, shippedLots, shops, users } from '../../src/server/schema';

test('HTTP concurrent checkout and repeated payment preserve stock and captured money', async ({baseURL}) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated test database required');
  const {db,close}=connectDb(url);
  const clients: Awaited<ReturnType<typeof request.newContext>>[]=[];
  try {
    const [seller,...buyers]=await db.insert(users).values(Array.from({length:3},()=>({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [app]=await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
    const [shop]=await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
    const content={name:'Hàng mẫu',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product]=await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku]=await db.insert(productSkus).values({shop:shop.id,product:product.id,code:'T65',price:230000,grams:500,package:'Hộp'}).returning();
    const [lot]=await db.insert(inventoryLots).values({sku:sku.id,code:'T65',quantity:1}).returning();
    await db.insert(deliveryRoutes).values({shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0});
    const addresses=await db.insert(customerAddresses).values(buyers.map(b=>({owner:b.id,address:'Mẫu',province:'46',category:'Nhà riêng'}))).returning();
    await db.insert(phoneChecks).values(buyers.map(b=>({owner:b.id,phone:'0900000000',verifiedAt:new Date()})));
    for (const buyer of buyers) clients.push(await request.newContext({baseURL,extraHTTPHeaders:{cookie:`mv-session=${await issue(db,buyer.id,'session')}; mv-active-role=Customer:global:`}}));
    const inputs=addresses.map(a=>({address:a.id,province:'46',service:'standard',lines:[{sku:sku.id,quantity:1}]}));
    const previews=await Promise.all(clients.map((c,i)=>c.post('/api/checkout',{data:{action:'preview',...inputs[i]}})));
    expect(previews.map(r=>r.status())).toEqual([200,200]);
    const revisions=await Promise.all(previews.map(async r=>(await r.json()).revision));
    const responses=await Promise.all(clients.map((c,i)=>c.post('/api/checkout',{data:{action:'confirm',...inputs[i],accepted:revisions[i],key:crypto.randomUUID(),common:'vietqr'}})));
    expect(responses.map(r=>r.status()).sort()).toEqual([200,409]);
    const winner=responses.findIndex(r=>r.status()===200);
    const orders=await db.select().from(checkoutOrders).where(eq(checkoutOrders.shop,shop.id));
    expect(orders).toHaveLength(1);
    const [payment]=await db.select().from(checkoutPayments).where(eq(checkoutPayments.id,orders[0].payment!));
    const paymentResponses=await Promise.all([1,2].map(()=>clients[winner].post('/api/checkout',{data:{action:'demo-payment',id:payment.id,reference:payment.id,amount:230000}})));
    expect(paymentResponses.map(r=>r.status())).toEqual([200,200]);
    expect((await db.select().from(checkoutOrders).where(eq(checkoutOrders.id,orders[0].id)))[0]).toMatchObject({captured:230000,status:'allocated'});
    expect(await db.select().from(checkoutHolds).where(eq(checkoutHolds.lot,lot.id))).toMatchObject([{quantity:1}]);
    expect((await db.select().from(inventoryLots).where(eq(inventoryLots.id,lot.id)))[0].quantity).toBe(1);
  } finally { await Promise.all(clients.map(c=>c.dispose())); await close(); }
});

test('buyer cancellation races seller handover through application actions', async ({browser, baseURL}) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated test database required');
  const {db, close} = connectDb(url);
  const buyerContext = await browser.newContext();
  const sellerContext = await browser.newContext();
  const fileKey = crypto.randomUUID();
  try {
    const [seller,buyer] = await db.insert(users).values(Array.from({length:2},()=>({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    await mkdir('.mv-private/files',{recursive:true});
    await writeFile(`.mv-private/files/${fileKey}`,'Giấy tờ giả lập T65');
    const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{origin:{key:fileKey,size:24,type:'text/plain'}}}).returning();
    const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
    const content = {name:'Hàng mẫu',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:'T65-RACE',price:230000,grams:500,package:'Hộp'}).returning();
    const [lot] = await db.insert(inventoryLots).values({sku:sku.id,code:'T65-RACE',quantity:1}).returning();
    await db.insert(deliveryRoutes).values({shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0});
    const [address] = await db.insert(customerAddresses).values({owner:buyer.id,address:'Mẫu',province:'46',category:'Nhà riêng'}).returning();
    await db.insert(phoneChecks).values({owner:buyer.id,phone:'0900000000',verifiedAt:new Date()});
    await buyerContext.addCookies([{name:'mv-session',value:await issue(db,buyer.id,'session'),url:baseURL!},{name:'mv-active-role',value:'Customer:global:',url:baseURL!}]);
    await sellerContext.addCookies([{name:'mv-session',value:await issue(db,seller.id,'session'),url:baseURL!},{name:'mv-active-role',value:`Seller:shop:${shop.id}`,url:baseURL!}]);
    const input = {address:address.id,province:'46',service:'standard',lines:[{sku:sku.id,quantity:1}]};
    const preview = await (await buyerContext.request.post(`${baseURL}/api/checkout`,{data:{action:'preview',...input}})).json();
    expect((await buyerContext.request.post(`${baseURL}/api/checkout`,{data:{action:'confirm',...input,accepted:preview.revision,key:crypto.randomUUID(),common:'vietqr'}})).status()).toBe(200);
    const [order] = await db.select().from(checkoutOrders).where(eq(checkoutOrders.shop,shop.id));
    const [payment] = await db.select().from(checkoutPayments).where(eq(checkoutPayments.id,order.payment!));
    expect((await buyerContext.request.get(`${baseURL}/don-hang/${payment.id}/qr`)).status()).toBe(200);
    expect((await sellerContext.request.get(`${baseURL}/don-hang/${payment.id}/qr`)).status()).toBe(403);
    expect((await buyerContext.request.get(`${baseURL}/api/documents?id=${app.id}&kind=origin`)).status()).toBe(404);
    const document = await sellerContext.request.get(`${baseURL}/api/documents?id=${app.id}&kind=origin`);
    expect(document.status()).toBe(200);
    expect(await document.text()).toBe('Giấy tờ giả lập T65');
    const publicTrace = await request.newContext({baseURL});
    try {
      expect((await publicTrace.get(`/truy-xuat/${lot.id}/qr`)).status()).toBe(200);
      const body = await (await publicTrace.get(`/truy-xuat/${lot.id}`)).text();
      for (const secret of [buyer.email,order.id,payment.id,fileKey]) expect(body).not.toContain(secret);
      expect((await publicTrace.get(`/api/documents?id=${app.id}&kind=origin`)).status()).toBe(404);
    } finally { await publicTrace.dispose(); }
    expect((await buyerContext.request.post(`${baseURL}/api/checkout`,{data:{action:'demo-payment',id:payment.id,reference:payment.id,amount:230000}})).status()).toBe(200);
    await dispatch(db,shop.id,order.id,'confirm',crypto.randomUUID());
    const buyerPage = await buyerContext.newPage(), sellerPage = await sellerContext.newPage();
    await Promise.all([buyerPage.goto(`${baseURL}/don-hang`),sellerPage.goto(`${baseURL}/don-ban`)]);
    const buyerAction = buyerPage.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/don-hang');
    const sellerAction = sellerPage.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/don-ban');
    await Promise.all([buyerPage.getByRole('button',{name:'Hủy riêng đơn này'}).click(),sellerPage.getByRole('button',{name:'Xác nhận đã bàn giao'}).click(),buyerAction,sellerAction]);
    await expect.poll(async () => (await db.select().from(checkoutOrders).where(eq(checkoutOrders.id,order.id)))[0].status).toMatch(/^(cancelled|shipped)$/);
    const [final] = await db.select().from(checkoutOrders).where(eq(checkoutOrders.id,order.id));
    const shipments = await db.select().from(shippedLots).where(eq(shippedLots.order,order.id));
    const returns = await db.select().from(refunds).where(eq(refunds.order,order.id));
    expect(['cancelled','shipped']).toContain(final.status);
    expect(final.captured).toBe(230000);
    expect(shipments).toHaveLength(final.status === 'shipped' ? 1 : 0);
    expect(returns).toHaveLength(final.status === 'cancelled' ? 1 : 0);
    if (returns.length) expect(returns[0]).toMatchObject({goods:230000,shipping:0,status:'pending'});
    if (shipments.length) expect(shipments[0]).toMatchObject({lot:lot.id,quantity:1});
  } finally { await buyerContext.close(); await sellerContext.close(); await close(); await rm(`.mv-private/files/${fileKey}`,{force:true}); }
});
