import { expect, test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { users } from '../../src/server/schema';

test('admin reviews and publishes a draft, then hides it from guests', async ({page, context, browser, baseURL}, info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) {
    throw new Error('Dedicated test database required.');
  }
  const {db,close} = connectDb(url);
  const guest = await browser.newContext({baseURL});
  try {
    const [admin] = await db.insert(users).values({
      email:`${crypto.randomUUID()}@example.org`, verified:true, platform:'Admin',
    }).returning();
    await context.addCookies([
      {name:'mv-session',value:await issue(db,admin.id,'session'),url:baseURL!},
      {name:'mv-active-role',value:'Admin:platform:',url:baseURL!},
    ]);
    const publicPage = await guest.newPage();
    const title = `Sản vật mẫu ${crypto.randomUUID().slice(0,8)}`;
    await page.goto('/quan-tri-noi-dung');
    await page.getByRole('textbox',{name:'Tiêu đề',exact:true}).fill(title);
    await page.getByRole('textbox',{name:'Nội dung',exact:true}).fill('Bài viết giả lập về đặc sản Huế.');
    await page.getByRole('combobox',{name:'Địa phương',exact:true}).selectOption('46');
    await page.getByRole('button',{name:'Tạo bản nháp'}).click();
    const article = page.getByRole('article').filter({has:page.getByRole('heading',{name:title})});
    await expect(article.getByText('Bản nháp chưa duyệt')).toBeVisible();
    await publicPage.goto('/bo-suu-tap');
    await expect(publicPage.getByRole('link',{name:title})).toHaveCount(0);

    await article.getByRole('button',{name:'Duyệt bản đã lưu'}).click();
    await expect(article.getByText('Bản nháp đã duyệt')).toBeVisible();
    await publicPage.reload();
    await expect(publicPage.getByRole('link',{name:title})).toHaveCount(0);

    await article.getByRole('button',{name:'Công bố bản đã duyệt'}).click();
    await expect(article.getByRole('link',{name:'Xem bản công bố'})).toBeVisible();
    await publicPage.reload();
    await publicPage.getByRole('link',{name:title}).click();
    await expect(publicPage.getByRole('heading',{name:title})).toBeVisible();
    await expect(publicPage.getByRole('link',{name:'Huế',exact:true})).toHaveAttribute('href','/tim-kiem?province=46');
    const publishedUrl = publicPage.url();
    await page.screenshot({path:info.outputPath('t34-admin.png'),fullPage:true});
    await article.getByRole('button',{name:'Ẩn bản công bố'}).click();
    await expect(article.getByRole('link',{name:'Xem bản công bố'})).toHaveCount(0);
    expect((await publicPage.goto(publishedUrl))?.status()).toBe(404);
  } finally {
    await guest.close();
    await close();
  }
});
