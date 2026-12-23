import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, checkoutPayments, events, invitations, refunds, shops, users } from '../../src/server/schema';

test('a shared payment refunds only the cancelled order and finance records it once', async ({page,context,baseURL},info) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close}=connectDb(url);
  try {
    const [seller,buyer,finance]=await db.insert(users).values(Array.from({length:3},()=>({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [application]=await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
    const [shop]=await db.insert(shops).values({owner:seller.id,application:application.id,registration:crypto.randomUUID()}).returning();
    await db.insert(invitations).values({shop:shop.id,member:finance.id,status:'active',role:'FinanceStaff'});
    const [batch]=await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [payment]=await db.insert(checkoutPayments).values({batch:batch.id,method:'vietqr',amount:550000,expiresAt:new Date(Date.now()+3600000),receivedAt:new Date()}).returning();
    const orders=await db.insert(checkoutOrders).values([230000,320000].map(total=>({batch:batch.id,shop:shop.id,payment:payment.id,total,captured:total,status:'allocated',snapshot:{address:'Mẫu',province:'46',service:'standard',eta:new Date().toISOString(),goods:total,fee:0,commissionBasisPoints:300,method:'vietqr' as const,lines:[]}}))).returning();
    const role=async(user:string,grant:string)=>context.addCookies([{name:'mv-session',value:await issue(db,user,'session'),url:baseURL!,httpOnly:true},{name:'mv-active-role',value:grant,url:baseURL!,httpOnly:true}]);
    await role(buyer.id,'Customer:global:');
    await page.goto('/don-hang');
    const first=page.locator('article').filter({hasText:orders[0].id});
    await first.getByRole('button',{name:'Hủy riêng đơn này'}).click();
    await expect(first).toContainText('Hoàn tiền: 230.000 đ');
    await expect(page.locator('article').filter({hasText:orders[1].id})).toContainText('Đã thu 320.000 đ');
    await page.screenshot({path:info.outputPath('khach-hoan.png'),fullPage:true});
    await role(finance.id,`FinanceStaff:shop:${shop.id}`);
    await page.goto('/tra-soat');
    const entry=page.getByRole('listitem').filter({hasText:orders[0].id});
    await expect(entry).toContainText('Tiền hàng 230.000 đ');
    await entry.getByRole('button',{name:'Ghi nhận hoàn mô phỏng'}).click();
    await expect(entry).toContainText('completed');
    await page.reload();
    await expect(entry.getByRole('button',{name:'Ghi nhận hoàn mô phỏng'})).toHaveCount(0);
    await page.screenshot({path:info.outputPath('tai-chinh-hoan.png'),fullPage:true});
    expect(await db.select().from(refunds).where(eq(refunds.order,orders[0].id))).toMatchObject([{goods:230000,shipping:0,status:'completed'}]);
    expect(await db.select().from(refunds).where(eq(refunds.order,orders[1].id))).toHaveLength(0);
    expect(await db.select().from(events).where(eq(events.actor,finance.id))).toHaveLength(1);
  } finally { await close(); }
});
