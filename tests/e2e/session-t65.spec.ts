import { expect, test } from '@playwright/test';
import { connectDb } from '../../src/server/db';
import { register, verify } from '../../src/server/account';

test('email login creates sessions and logout everywhere revokes another browser', async ({browser,baseURL}) => {
  const url=process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated test database required');
  const {db,close}=connectDb(url);
  const a=await browser.newContext(), b=await browser.newContext();
  const email=`${crypto.randomUUID()}@example.org`, password='DemoPassword123';
  try {
    await verify(db,await register(db,email,password));
    const first=await a.newPage(), second=await b.newPage();
    for (const [page, next] of [[first, '/'], [second, '/yeu-thich']] as const) {
      const path = next === '/' ? '/tai-khoan' : '/tai-khoan?' + new URLSearchParams({ next });
      await page.goto(`${baseURL}${path}`);
      await page.getByLabel('Email',{exact:true}).first().fill(email);
      await page.getByLabel('Mật khẩu',{exact:true}).first().fill(password);
      await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
      await expect(page).toHaveURL(`${baseURL}${next}`);
      await page.goto(`${baseURL}/tai-khoan`);
      await expect(page.getByText(email)).toBeVisible();
    }
    const cookie=(await a.cookies()).find(c=>c.name==='mv-session');
    expect(cookie).toMatchObject({httpOnly:true,sameSite:'Lax'});
    await first.getByRole('button',{name:'Đăng xuất mọi thiết bị'}).click();
    await expect(first.getByRole('status')).toContainText('đăng xuất mọi thiết bị');
    await second.reload();
    await expect(second.getByRole('button',{name:'Đăng nhập',exact:true})).toBeVisible();
    await expect(second.getByText(email)).toHaveCount(0);
  } finally { await a.close(); await b.close(); await close(); }
});
