import { expect, test, request } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutHolds, checkoutOrders, checkoutPayments, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, shops, users } from '../../src/server/schema';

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
