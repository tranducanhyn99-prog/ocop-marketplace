import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { reviewOcopOrders } from '../../src/server/after-sales';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, events, productCertificates, products, productSkus, shops, users } from '../../src/server/schema';

test('Admin can authorize delivery to continue after an OCOP revocation', async ({page,context,baseURL}) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close} = connectDb(url);
  try {
    const [seller,buyer,support,admin] = await db.insert(users).values([undefined,undefined,'SupportStaff','Admin']
      .map(platform => ({email:`${crypto.randomUUID()}@example.org`,verified:true,platform}))).returning();
    const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
    const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
    const content = {name:'Sản phẩm OCOP mẫu',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:'OCOP-MAU',price:115000,package:'Hộp',grams:500}).returning();
    const now = new Date(), expiresAt = new Date(+now+86_400_000);
    const [cert] = await db.insert(productCertificates).values({product:product.id,certificate:'OCOP-MAU',stars:3,startsAt:now,expiresAt,revoked:true}).returning();
    const [batch] = await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [order] = await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:115000,status:'shipped',shippedAt:now,
      snapshot:{address:'Mẫu',province:'46',service:'standard',eta:expiresAt.toISOString(),goods:115000,fee:0,commissionBasisPoints:300,method:'cod',
        lines:[{sku:sku.id,code:sku.code,product:product.id,name:content.name,unitPrice:115000,quantity:1,grams:500,remainingHours:0,
          ocop:{certificate:cert.certificate,stars:3,expiresAt:expiresAt.toISOString()}}]}}).returning();
    await reviewOcopOrders(db);
    const enter = async (userId:string,role:string,path:string) => {
      await context.addCookies([{name:'mv-session',value:await issue(db,userId,'session'),url:baseURL!,httpOnly:true},
        {name:'mv-active-role',value:role,url:baseURL!,httpOnly:true}]);
      await page.goto(path);
    };
    const incident = page.getByRole('listitem').filter({hasText:order.id});
    const delivery = page.getByRole('form',{name:`Đơn ${order.id}`});
    await enter(seller.id,`Seller:shop:${shop.id}`,'/don-ban');
    await expect(delivery.getByText(/Tạm dừng để quản trị kiểm tra/)).toBeVisible();
    await expect(delivery.getByRole('button',{name:'Xác nhận giao đủ mẫu'})).toHaveCount(0);
    await enter(support.id,'SupportStaff:platform:','/hau-mai');
    await expect(incident).toHaveCount(0);
    await enter(admin.id,'Admin:platform:','/hau-mai');
    const reason = 'Đã đánh giá, hàng có thể tiếp tục giao';
    await incident.getByLabel('Lý do xử lý thu hồi OCOP').fill(reason);
    await incident.getByRole('button',{name:'Cho phép tiếp tục giao đơn đang vận chuyển'}).click();
    await expect(page.getByRole('status')).toContainText('Đã cho phép tiếp tục giao');
    await expect(incident).toHaveCount(0);
    expect(await db.select().from(events).where(eq(events.target,`order/${order.id}/ocop/${cert.id}`)))
      .toMatchObject([{actor:admin.id,role:'Admin',after:'continue_delivery',reason}]);
    await enter(seller.id,`Seller:shop:${shop.id}`,'/don-ban');
    await delivery.getByRole('button',{name:'Xác nhận giao đủ mẫu'}).click();
    await expect(delivery.getByText(/delivered/)).toBeVisible();
  } finally { await close(); }
});

test('CSKH records a real contact separately from escalation', async ({page,context,baseURL},info) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated test database required');
  const {db,close}=connectDb(url);
  try {
    const [seller,buyer,support] = await db.insert(users).values([undefined,undefined,'SupportStaff'].map(platform=>({email:crypto.randomUUID()+'@example.org',verified:true,platform}))).returning();
    const [app]=await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
    const [shop]=await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
    const [batch]=await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [order]=await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:0,status:'allocated',ocopStage:'support',ocopSince:new Date(Date.now()-25*3600000),snapshot:{address:'Mẫu',province:'46',service:'standard',eta:new Date().toISOString(),goods:0,fee:0,commissionBasisPoints:300,method:'cod',lines:[]}}).returning();
    await context.addCookies([{name:'mv-session',value:await issue(db,support.id,'session'),url:baseURL!},{name:'mv-active-role',value:'SupportStaff:platform:',url:baseURL!}]);
    await page.goto('/hau-mai');
    const incident=page.getByRole('listitem').filter({hasText:order.id});
    await expect(incident.getByText('Quá 24 giờ, CSKH cần liên hệ')).toBeVisible();
    await incident.getByLabel('Kết quả liên hệ').fill('Đã gọi, khách sẽ phản hồi');
    await incident.getByRole('button',{name:'Ghi nhận liên hệ'}).click();
    await expect(incident.getByLabel('Lịch sử liên hệ CSKH')).toContainText('Đã gọi, khách sẽ phản hồi');
    await expect(incident.getByLabel('Lịch sử liên hệ CSKH')).toContainText(support.id);
    const element = await incident.elementHandle();
    await element!.evaluate(el => { el.innerHTML = el.innerHTML.replace(/[0-9a-f]{8}-[0-9a-f-]{27,}/gi,'[đã ẩn]'); });
    await element!.screenshot({path:info.outputPath('ocop-contact.png')});
    expect(await db.select().from(events).where(eq(events.target,`order/${order.id}/ocop-contact`))).toMatchObject([{actor:support.id,role:'SupportStaff',reason:'Đã gọi, khách sẽ phản hồi'}]);
  } finally {await close();}
});
