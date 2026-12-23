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
