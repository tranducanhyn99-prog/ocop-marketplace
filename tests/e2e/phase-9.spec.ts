import { writeFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, invitations, refunds, shops, users } from '../../src/server/schema';

test('finance exports Excel/PDF and denies downloads under unrelated roles',async ({page,context,baseURL},info) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close}=connectDb(url);
  try {
    const [seller,employee,buyer,support,warehouse]=await db.insert(users).values(Array.from({length:5},(_,i)=>({email:`${crypto.randomUUID()}@example.org`,verified:true,...(i===3?{platform:'SupportStaff'}:{})}))).returning();
    const [app]=await db.insert(applications).values({owner:seller.id,state:'approved',profile:{kind:'HTX',name:'HTX tài chính mẫu'},files:{}}).returning();
    const [shop]=await db.insert(shops).values({application:app.id,registration:crypto.randomUUID(),owner:seller.id}).returning();
    await db.insert(invitations).values([{shop:shop.id,member:employee.id,status:'active',role:'FinanceStaff'},
      {shop:shop.id,member:warehouse.id,status:'active',role:'WarehouseStaff'}]);
    const [batch]=await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [order]=await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:530000,captured:530000,codCapturedAt:new Date(),status:'completed',deliveredAt:new Date(),completedAt:new Date(),
      snapshot:{address:'mẫu',province:'46',service:'standard',eta:new Date().toISOString(),goods:500000,fee:30000,commissionBasisPoints:300,method:'cod',lines:[]}}).returning();
    await db.insert(refunds).values({order:order.id,key:'partial',method:'cod',goods:100000,shipping:0,reason:'Mô phỏng',status:'completed',completedAt:new Date()});
    const token=await issue(db,employee.id,'session');
    const role=async (session:string,grant:string) => context.addCookies([{name:'mv-session',value:session,url:baseURL!,httpOnly:true},{name:'mv-active-role',value:grant,url:baseURL!,httpOnly:true}]);
    await role(token,`FinanceStaff:shop:${shop.id}`);
    await page.goto('/tai-chinh');
    const own=page.getByRole('article',{name:`Tài chính ${order.id}`});
    await expect(own.getByText(/Hoa hồng 3%: 12.000 đ/)).toBeVisible();
    await page.screenshot({path:info.outputPath('hoa-hong.png'),fullPage:true});
    await page.getByRole('link',{name:'Xuất báo cáo'}).click();
    await expect(page.getByRole('heading',{name:'Doanh thu và hoa hồng'})).toBeVisible();
    const excel=(await page.getByRole('link',{name:'Tải Excel'}).getAttribute('href'))!, pdf=(await page.getByRole('link',{name:'Tải PDF'}).getAttribute('href'))!;
    const pdfFile=await context.request.get(pdf);
    expect(pdfFile.status()).toBe(200);
    expect((await pdfFile.body()).subarray(0,5).toString()).toBe('%PDF-');
    const workbook=await context.request.get(excel);
    expect(workbook.status()).toBe(200);
    expect((await workbook.body()).subarray(0,4)).toEqual(Buffer.from([80,75,3,4]));
    await writeFile(info.outputPath('doanh-thu-mau.xlsx'),await workbook.body());
    await writeFile(info.outputPath('doanh-thu-mau.pdf'),await pdfFile.body());
    await page.screenshot({path:info.outputPath('xuat-bao-cao.png'),fullPage:true});
    const checkExports=async(kinds:string[])=>{
      for(const kind of kinds) for(const format of ['xlsx','pdf']){
        const file=await context.request.get('/api/bao-cao/'+kind+'?format='+format);
        expect(file.status()).toBe(200);
        const signature=format==='xlsx'?'PK':'%PDF-';
        expect((await file.body()).subarray(0,signature.length).toString()).toBe(signature);
      }
    };
    await checkExports(['revenue','settlement','cooperative','members']);
    await role(await issue(db,warehouse.id,'session'),`WarehouseStaff:shop:${shop.id}`);
    await checkExports(['inventory']);
    expect((await context.request.get(excel)).status()).toBe(404);
    expect((await context.request.get('/api/bao-cao/inventory?format=xlsx')).status()).toBe(200);
    await role(await issue(db,seller.id,'session'),`CooperativeManager:cooperative:${shop.id}`);
    expect((await context.request.get(excel)).status()).toBe(404);
    expect((await context.request.get('/api/bao-cao/members?format=xlsx')).status()).toBe(200);
    await role(await issue(db,support.id,'session'),'SupportStaff:platform:');
    await checkExports(['aftersales']);
    expect((await context.request.get('/api/bao-cao/aftersales?format=pdf')).status()).toBe(200);
    expect((await context.request.get(excel)).status()).toBe(404);
  } finally { await close(); }
});
