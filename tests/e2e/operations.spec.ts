import { expect,test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications,noticeAssignments,users } from '../../src/server/schema';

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
    await entry.getByRole('button',{name:'Đánh dấu đã đọc'}).click();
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

test('shared platform queue separates moderators and outstanding work',async({page,context,baseURL},info)=>{
  const url=process.env.TEST_DATABASE_URL;
  if(!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated database required');
  const {db,close}=connectDb(url);
  try {
    const staff=await db.insert(users).values([1,2].map(()=>({
      email:crypto.randomUUID()+'@example.org',verified:true,platform:'Moderator'
    }))).returning();
    const apps=await db.insert(applications).values([...staff,staff[0]].map(u=>({
      owner:u.id,state:'pending',profile:{},files:{}
    }))).returning();
    await db.insert(noticeAssignments).values(staff.map((u,i)=>({
      key:'review/'+apps[i].id+'/pending',role:'Moderator',owner:u.id
    })));
    const row=(i:number)=>page.getByRole('article').filter({hasText:'Hồ sơ #'+apps[i].id+' chờ duyệt'});
    const filter=async(person:string)=>{
      await page.getByLabel('Người phụ trách').selectOption(person);
      await page.getByRole('button',{name:'Lọc thông báo'}).click();
      await expect(page).toHaveURL(url=>url.searchParams.get('person')===person);
    };
    for(const u of staff){
      await context.addCookies([{name:'mv-session',value:await issue(db,u.id,'session'),url:baseURL!},
        {name:'mv-active-role',value:'Moderator:platform:',url:baseURL!}]);
      await page.goto('/thong-bao');
      await expect(row(2)).toContainText('Chưa có người nhận');
      for(const i of [0,1]){
        await filter(staff[i].id);
        await expect(row(i)).toContainText(staff[i].id.slice(0,8));
        await expect(row(1-i)).toHaveCount(0);
        await expect(row(2)).toHaveCount(0);
      }
      await page.screenshot({path:info.outputPath('queue-filter.png'),fullPage:true});
      await filter('claimed');
      await expect(row(0)).toHaveCount(1);
      await expect(row(1)).toHaveCount(1);
      await expect(row(2)).toHaveCount(0);
      await filter('unclaimed');
      await expect(row(2)).toBeVisible();
      await expect(row(0)).toHaveCount(0);
      await expect(row(1)).toHaveCount(0);
      await filter('');
      for(const i of [0,1,2]) await expect(row(i)).toHaveCount(1);
    }
  } finally {await close();}
});

test('T57 two sessions race to claim, only holder releases and colleague can claim next',async({browser,page,baseURL},info)=>{
  const url=process.env.TEST_DATABASE_URL;
  if(!url || url!==process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated database required');
  const {db,close}=connectDb(url);
  const second=await browser.newPage({baseURL,viewport:page.viewportSize(),isMobile:info.project.use.isMobile,hasTouch:info.project.use.hasTouch});
  const pages=[page,second];
  try {
    const staff=await db.insert(users).values([1,2].map(()=>({
      email:crypto.randomUUID()+'@example.org',verified:true,platform:'Moderator'
    }))).returning();
    const [app]=await db.insert(applications).values({owner:staff[0].id,state:'pending',profile:{},files:{}}).returning();
    const tokens=await Promise.all(staff.map(u=>issue(db,u.id,'session')));
    const login=(i:number,as:number)=>pages[i].context().addCookies([
      {name:'mv-session',value:tokens[as],url:baseURL!,httpOnly:true},
      {name:'mv-active-role',value:'Moderator:platform:',url:baseURL!}
    ]);
    const row=(i:number)=>pages[i].getByRole('article').filter({hasText:'Hồ sơ #'+app.id+' chờ duyệt'});
    const button=(i:number,name:string)=>row(i).getByRole('button',{name,exact:true});
    await Promise.all(pages.map(async(p,i)=>{
      await login(i,i);
      await p.goto('/thong-bao');
      await expect(button(i,'Nhận việc')).toBeVisible();
    }));
    await Promise.all([0,1].map(i=>button(i,'Nhận việc').click()));
    await Promise.all(pages.map(p=>expect(p).toHaveURL(u=>u.searchParams.has('work'))));
    const results=pages.map(p=>new URL(p.url()).searchParams.get('work'));
    expect([...results].sort()).toEqual(['claimed','conflict']);
    const winner=results.indexOf('claimed'),other=1-winner;
    for(const i of [winner,other]){
      await pages[i].reload();
      await expect(row(i)).toContainText(staff[winner].id.slice(0,8));
      await expect(row(i)).toContainText('Chưa đọc');
      await expect(button(i,'Trả việc')).toHaveCount(i===winner?1:0);
    }
    await row(winner).screenshot({path:info.outputPath('holder.png')});
    // Replay a previously rendered release form with the other session.
    await login(winner,other);
    await button(winner,'Trả việc').click();
    await expect(pages[winner]).toHaveURL(/work=conflict/);
    await expect(row(winner)).toContainText(staff[winner].id.slice(0,8));
    await login(winner,winner);
    await pages[winner].goto('/thong-bao');
    await button(winner,'Đánh dấu đã đọc').click();
    await expect(row(winner)).toContainText('Đã đọc');
    await button(winner,'Trả việc').click();
    await expect(pages[winner]).toHaveURL(/work=released/);
    for(const i of [winner,other]){
      await pages[i].goto('/thong-bao?person=unclaimed');
      await expect(button(i,'Nhận việc')).toBeVisible();
      await expect(row(i)).toContainText(i===winner?'Đã đọc':'Chưa đọc');
    }
    await row(other).screenshot({path:info.outputPath('returned.png')});
    await button(other,'Nhận việc').click();
    await expect(pages[other]).toHaveURL(/work=claimed/);
    await pages[winner].goto('/thong-bao?person='+staff[other].id);
    await expect(row(winner)).toContainText(staff[other].id.slice(0,8));
  } finally {await second.close();await close();}
});
