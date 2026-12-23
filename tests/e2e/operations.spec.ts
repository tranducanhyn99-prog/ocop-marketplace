import { expect,test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications,users } from '../../src/server/schema';

test('moderator filters and reads one alert, only system administrator sees settings',async ({page,context,baseURL})=>{
  const url=process.env.TEST_DATABASE_URL;
  if(!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated database required');
  const {db,close}=connectDb(url);
  try {
    const [moderator,admin]=await db.insert(users).values(['Moderator','SuperAdmin'].map(platform=>({
      email:crypto.randomUUID()+'@example.org',verified:true,platform
    }))).returning();
    const [app]=await db.insert(applications).values({owner:moderator.id,state:'pending',profile:{},files:{}}).returning();
    async function enter(user:typeof moderator) {
      await context.addCookies([
        {name:'mv-session',value:await issue(db,user.id,'session'),url:baseURL!},
        {name:'mv-active-role',value:user.platform+':platform:',url:baseURL!}
      ]);
      await page.goto('/thong-bao');
    }
    await enter(moderator);
    await expect(page.getByText('Cấu hình vận hành')).toHaveCount(0);
    await page.getByLabel('Nghiệp vụ').selectOption('Kiểm duyệt');
    await page.getByRole('button',{name:'Lọc thông báo'}).click();
    const entry=page.getByRole('article').filter({hasText:'Hồ sơ #'+app.id+' chờ duyệt'});
    await entry.getByRole('button').click();
    await expect(entry.getByText(/Đã đọc/)).toBeVisible();
    await enter(admin);
    await expect(page.getByLabel('Giữ tồn (phút)')).toBeVisible();
    await expect(entry).toHaveCount(0);
  } finally {await close();}
});

test('dashboard compares Vietnam periods and denies forged scope',async({context,page,baseURL},info)=>{
  const url=process.env.TEST_DATABASE_URL;
  if(!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated database required');
  const {db,close}=connectDb(url);
  try {
    const [admin]=await db.insert(users).values({platform:'Admin',verified:true,email:crypto.randomUUID()+'@example.org'}).returning();
    await context.addCookies([{name:'mv-session',value:await issue(db,admin.id,'session'),url:baseURL!}]);
    expect((await context.request.get('/api/tong-quan')).status()).toBe(403);
    await context.addCookies([{name:'mv-active-role',value:'Admin:platform:',url:baseURL!}]);
    expect((await context.request.get('/api/tong-quan?shop='+crypto.randomUUID())).status()).toBe(400);
    await page.goto('/tong-quan');
    await page.getByLabel('Kỳ báo cáo').selectOption('week');
    await page.getByRole('button',{name:'Áp dụng'}).click();
    await expect(page).toHaveURL(/range=week/);
    await expect(page.getByText('GMV',{exact:true})).toBeVisible();
    await expect(page.getByText(/So với/)).toBeVisible();
    await expect(page.getByText(/Đặt hàng trên lượt xem/)).toBeVisible();
    await page.screenshot({path:info.outputPath('dashboard.png'),fullPage:true});
    const res=await context.request.get('/api/tong-quan?range=week');
    expect(res.ok()).toBeTruthy();
    expect((await res.json()).current['Tài chính'].GMV).toBeGreaterThanOrEqual(0);
  } finally {await close();}
});

test('admin exports all eight reports and a buyer cannot reuse their URLs',async({context,page,baseURL})=>{
  test.setTimeout(90000);
  const url=process.env.TEST_DATABASE_URL;
  if(!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated database required');
  const {db,close}=connectDb(url);
  try {
    const [admin]=await db.insert(users).values({platform:'Admin',verified:true,email:crypto.randomUUID()+'@example.org'}).returning();
    await context.addCookies([{name:'mv-session',value:await issue(db,admin.id,'session'),url:baseURL!},
      {name:'mv-active-role',value:'Admin:platform:',url:baseURL!}]);
    await page.goto('/tong-quan?range=today');
    await page.getByRole('link',{name:'Báo cáo cùng kỳ'}).click();
    await expect(page.getByRole('heading',{name:'Tổng quan hoạt động toàn sàn'})).toBeVisible();
    const urls:string[]=[];
    for(const format of ['xlsx','pdf']) {
      const href=await page.getByRole('link',{name:format==='xlsx'?'Tải Excel':'Tải PDF'}).getAttribute('href');
      for(const kind of ['overview','orders','ocop','regions','trace','shipping','violations','audit']) {
        const path=href!.replace('/overview?', '/'+kind+'?');
        urls.push(path);
        const file=await context.request.get(path);
        expect(file.status()).toBe(200);
        expect((await file.body()).toString('ascii',0,format==='xlsx'?2:5)).toBe(format==='xlsx'?'PK':'%PDF-');
      }
    }
    await context.addCookies([{name:'mv-active-role',value:'Customer:self:'+admin.id,url:baseURL!}]);
    for(const path of urls) expect((await context.request.get(path)).status()).toBe(404);
  } finally {await close();}
});
