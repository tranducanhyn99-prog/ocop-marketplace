import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, invitations, shops, users } from '../../src/server/schema';

test('revoked finance access stops on the next request and never exposes another shop',async ({page,context,baseURL},info)=>{
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close}=connectDb(url);
  try {
    const [seller,otherSeller,employee,buyer]=await db.insert(users).values(Array.from({length:4},()=>({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [firstApp,secondApp]=await db.insert(applications).values([seller,otherSeller].map(owner=>({owner:owner.id,state:'approved',profile:{},files:{}}))).returning();
    const [firstShop,secondShop]=await db.insert(shops).values([{owner:seller.id,application:firstApp.id,registration:crypto.randomUUID()},{owner:otherSeller.id,application:secondApp.id,registration:crypto.randomUUID()}]).returning();
    const [grant]=await db.insert(invitations).values({shop:firstShop.id,member:employee.id,status:'active',role:'FinanceStaff'}).returning();
    const [batch]=await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [own,other]=await db.insert(checkoutOrders).values([firstShop,secondShop].map(shop=>({batch:batch.id,shop:shop.id,total:100000,captured:100000,status:'completed',completedAt:new Date(),snapshot:{address:'Mẫu',province:'46',service:'standard',eta:new Date().toISOString(),goods:100000,fee:0,commissionBasisPoints:300,method:'cod' as const,lines:[]}}))).returning();
    await context.addCookies([{name:'mv-session',value:await issue(db,employee.id,'session'),url:baseURL!,httpOnly:true},{name:'mv-active-role',value:`FinanceStaff:shop:${firstShop.id}`,url:baseURL!,httpOnly:true}]);
    await page.goto('/tai-chinh');
    await expect(page.getByRole('article',{name:`Tài chính ${own.id}`})).toBeVisible();
    await expect(page.getByText(other.id)).toHaveCount(0);
    expect((await context.request.get('/api/bao-cao/revenue?format=pdf')).status()).toBe(200);
    await page.screenshot({path:info.outputPath('quyen-tai-chinh.png'),fullPage:true});
    await db.update(invitations).set({status:'revoked'}).where(eq(invitations.id,grant.id));
    expect((await context.request.get('/api/bao-cao/revenue?format=pdf')).status()).toBe(404);
    await page.reload();
    await expect(page).not.toHaveURL(/\/tai-chinh/);
    await expect(page.getByText(own.id)).toHaveCount(0);
    await page.screenshot({path:info.outputPath('quyen-thu-hoi.png'),fullPage:true});
  } finally { await close(); }
});
