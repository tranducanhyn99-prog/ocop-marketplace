import { writeFile } from 'node:fs/promises';
import { readSheet } from 'read-excel-file/node';
import { PDFParse } from 'pdf-parse';
import { expect, test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, invitations, inventoryLots, orderCases, products, productSkus, refunds, shippedLots, shops, users, settlementPeriods, settlementPayouts, settlementItems } from '../../src/server/schema';

test('finance exports Excel/PDF/CSV and denies downloads under unrelated roles',async ({page,context,baseURL},info) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close}=connectDb(url);
  try {
    const [seller,employee,buyer,support,warehouse,memberA,memberB]=await db.insert(users).values(Array.from({length:7},(_,i)=>({email:`${crypto.randomUUID()}@example.org`,verified:true,...(i===3?{platform:'SupportStaff'}:{})}))).returning();
    const [app]=await db.insert(applications).values({owner:seller.id,state:'approved',profile:{kind:'HTX',name:'HTX tài chính mẫu'},files:{}}).returning();
    const [shop]=await db.insert(shops).values({application:app.id,registration:crypto.randomUUID(),owner:seller.id}).returning();
    await db.insert(invitations).values([{shop:shop.id,member:employee.id,status:'active',role:'FinanceStaff'},
      {shop:shop.id,member:warehouse.id,status:'active',role:'WarehouseStaff'}]);
    const content={name:'Mật ong T62',category:'Thực phẩm chế biến' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product]=await db.insert(products).values({shop:shop.id,producer:memberA.id,draft:content,published:content}).returning();
    const [sku]=await db.insert(productSkus).values({product:product.id,shop:shop.id,code:'T62-SKU',grams:50,package:'Hộp',price:50000}).returning();
    const [lotA,lotB]=await db.insert(inventoryLots).values([{sku:sku.id,code:'T62-A',quantity:0,producer:memberA.id},{sku:sku.id,code:'T62-B',quantity:0,producer:memberB.id}]).returning();
    const [batch]=await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [order]=await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:530000,captured:530000,codCapturedAt:new Date(),status:'completed',deliveredAt:new Date(),completedAt:new Date(),
      snapshot:{address:'mẫu',province:'46',service:'standard',eta:new Date().toISOString(),goods:500000,fee:30000,commissionBasisPoints:300,method:'cod',lines:[{sku:sku.id,code:sku.code,product:product.id,name:content.name,unitPrice:50000,quantity:10,grams:50,remainingHours:0}]}}).returning();
    await db.insert(shippedLots).values([{order:order.id,sku:sku.id,lot:lotA.id,producer:memberA.id,quantity:6},{order:order.id,sku:sku.id,lot:lotB.id,producer:memberB.id,quantity:4}]);
    const [entry]=await db.insert(orderCases).values({order:order.id,sku:sku.id,lot:lotB.id,quantity:2,kind:'return',status:'approved',reason:'Mẫu'}).returning();
    await db.insert(refunds).values({order:order.id,case:entry.id,key:'partial',method:'cod',goods:100000,shipping:0,reason:'Mô phỏng',status:'completed',completedAt:new Date()});
    const cutoff=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
    await db.insert(settlementPeriods).values({cutoff}).onConflictDoNothing();
    await db.insert(settlementPayouts).values({cutoff,shop:shop.id,opening:0,net:388000,paid:388000,carry:0});
    await db.insert(settlementItems).values({cutoff,shop:shop.id,order:order.id,key:crypto.randomUUID(),goods:400000,commission:12000,net:388000});
    const [otherApp]=await db.insert(applications).values({owner:buyer.id,state:'approved',profile:{kind:'HTX',name:'HTX khác'},files:{}}).returning();
    const [otherShop]=await db.insert(shops).values({application:otherApp.id,registration:crypto.randomUUID(),owner:buyer.id}).returning();
    const [otherProduct]=await db.insert(products).values({shop:otherShop.id,producer:memberA.id,draft:content,published:content}).returning();
    const [otherSku]=await db.insert(productSkus).values({product:otherProduct.id,shop:otherShop.id,code:'T62-FOREIGN',grams:50,package:'Hộp',price:50000}).returning();
    await db.insert(inventoryLots).values({sku:otherSku.id,code:'T62-FOREIGN-LOT',quantity:99,producer:memberA.id});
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
    const csvHref = await page.getByRole('link', {name:'Tải CSV'}).getAttribute('href');
    const csvResponse = await context.request.get(csvHref!);
    expect(csvResponse.status()).toBe(200);
    const csvLines = (await csvResponse.body()).toString('utf8').slice(1).trimEnd().split('\r\n');
    const spreadsheet = await readSheet(await workbook.body());
    const expectedCsvLines = spreadsheet.map(row => row.filter(cell => cell !== null).map(cell =>
      typeof cell === 'number' ? String(cell) : '"' + String(cell).replaceAll('"','""') + '"',
    ).join(','));
    expect(csvLines).toEqual(expectedCsvLines);
    const revenueRow = page.getByRole('row').filter({hasText:order.id});
    await expect(revenueRow).toContainText('400.000');
    await expect(revenueRow).toContainText('388.000');
    const emptyCsv = await context.request.get('/api/bao-cao/revenue?format=csv&from=2000-01-01&to=2000-01-02');
    expect(emptyCsv.status()).toBe(200);
    expect((await emptyCsv.body()).toString('utf8').trimEnd().split('\r\n')).toHaveLength(3);

    await writeFile(info.outputPath('doanh-thu-mau.xlsx'),await workbook.body());
    await writeFile(info.outputPath('doanh-thu-mau.pdf'),await pdfFile.body());
    await page.screenshot({path:info.outputPath('xuat-bao-cao.png'),fullPage:true});
    const expected:Record<string,(string|number)[][]>={
      revenue:[[order.id,530000,100000,0,400000,12000,388000]],
      settlement:[[cutoff,'Tổng kỳ',388000,388000,0],[cutoff,'Ghi nhận',order.id,388000]],
      inventory:[['T62-SKU','T62-A',0],['T62-SKU','T62-B',0]],
      cooperative:[[2,10,10,2,400000]],
      members:[[memberA.id,6,6,0,300000,0,300000],[memberB.id,4,4,2,200000,100000,100000]],
      aftersales:[[order.id,'return',2,'approved'],[order.id,'Hoàn tiền',100000,0,'completed']],
    };
    const checkExports=async(kinds:string[])=>{
      for(const kind of kinds) for(const format of ['xlsx','pdf']){
        await page.goto('/bao-cao?kind='+kind);
        const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:format==='xlsx'?'Tải Excel':'Tải PDF'}).click()]);
        expect(download.suggestedFilename()).toContain(`mien-viet-${kind}-`);
        const body=await (await import('node:fs/promises')).readFile((await download.path())!);
        const signature=format==='xlsx'?'PK':'%PDF-';
        expect(body.subarray(0,signature.length).toString()).toBe(signature);
        if(format==='xlsx') {
          const rows=await readSheet(body);
          for(const expectedRow of expected[kind]) expect(rows.some(row=>expectedRow.every(value=>row.includes(value)))).toBe(true);
          if(kind==='inventory') expect(JSON.stringify(rows)).not.toContain('T62-FOREIGN');
        } else {
          const parser=new PDFParse({data:body});
          try {
            const text=(await parser.getText()).text.replace(/\s/g,'');
            for(const expectedRow of expected[kind]) for(const value of expectedRow) expect(text).toContain(String(value).replace(/\s/g,''));
            if(kind==='inventory') expect(text).not.toContain('T62-FOREIGN');
          } finally { await parser.destroy(); }
        }
      }
    };
    await checkExports(['revenue','settlement','cooperative','members']);
    const outside=await context.request.get('/api/bao-cao/revenue?format=xlsx&from=2000-01-01&to=2000-01-02');
    expect(outside.status()).toBe(200);
    expect(JSON.stringify(await readSheet(await outside.body()))).not.toContain(order.id);
    await page.goto('/bao-cao?kind=members');
    await expect(page.getByRole('cell',{name:memberA.id})).toBeVisible();
    await expect(page.getByRole('cell',{name:memberB.id})).toBeVisible();
    const rowA=page.getByRole('row').filter({hasText:memberA.id});
    const rowB=page.getByRole('row').filter({hasText:memberB.id});
    await expect(rowA).toContainText('300.000');
    await expect(rowB).toContainText('100.000');
    await page.screenshot({path:info.outputPath('thanh-vien-hoan-mot-phan.png'),fullPage:true});
    expect((await context.request.get('/api/bao-cao/revenue?format=invalid')).status()).toBe(400);
    expect((await context.request.get('/api/bao-cao/revenue?format=pdf&from=2026-02-30')).status()).toBe(400);
    await role(await issue(db,warehouse.id,'session'),`WarehouseStaff:shop:${shop.id}`);
    await checkExports(['inventory']);
    expect((await context.request.get(excel)).status()).toBe(404);
    expect((await context.request.get('/api/bao-cao/inventory?format=xlsx')).status()).toBe(200);
    await role(await issue(db,seller.id,'session'),`CooperativeManager:cooperative:${shop.id}`);
    expect((await context.request.get(excel)).status()).toBe(404);
    const coopWorkbook=await context.request.get('/api/bao-cao/members?format=xlsx');
    expect(coopWorkbook.status()).toBe(200);
    expect(JSON.stringify(await readSheet(await coopWorkbook.body()))).not.toContain('Tiền hàng ròng');
    const coopPdf=await context.request.get('/api/bao-cao/members?format=pdf');
    const coopParser=new PDFParse({data:await coopPdf.body()});
    try { expect((await coopParser.getText()).text.replace(/\s/g,'')).not.toContain('Tiềnhàngròng'); } finally { await coopParser.destroy(); }
    await page.goto('/bao-cao?kind=members');
    await expect(page.getByRole('columnheader',{name:'Tiền hàng ròng'})).toHaveCount(0);
    await expect(page.getByRole('cell',{name:memberA.id})).toBeVisible();
    await role(await issue(db,support.id,'session'),'SupportStaff:platform:');
    await checkExports(['aftersales']);
    expect((await context.request.get('/api/bao-cao/aftersales?format=pdf')).status()).toBe(200);
    expect((await context.request.get(excel)).status()).toBe(404);
  } finally { await close(); }
});
