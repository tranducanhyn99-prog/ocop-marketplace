import { randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutBatches, checkoutOrders, cooperativeRecords, dispatchEvents, shops, users } from '../../src/server/schema';

async function expectImageWithinCard(page: Page, name: string) {
  const image = page.getByRole('img', { name });
  await expect(image).toBeVisible();
  const { right, cardRight, viewport } = await image.evaluate((el) => ({
    right: el.getBoundingClientRect().right,
    cardRight: el.closest('main')!.getBoundingClientRect().right,
    viewport: document.documentElement.clientWidth,
  }));
  expect(right).toBeLessThanOrEqual(Math.min(cardRight, viewport));
}

test('Producer, HTX drafts, simultaneous approvals and public approved snapshot', async ({ page, browser, context, baseURL }, info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const { db, close } = connectDb(url);
  const contexts: BrowserContext[] = [];
  async function actor(ctx: BrowserContext) {
    const [user] = await db.insert(users).values({ email:`${randomUUID()}@example.org`, verified:true }).returning();
    await ctx.addCookies([{ name:'mv-session', value:await issue(db,user.id,'session'), url:baseURL!, httpOnly:true }]);
    return user.id;
  }
  async function cooperative(name: string, province = '46') {
    const ctx = await browser.newContext({ baseURL }); contexts.push(ctx);
    const owner = await actor(ctx);
    const [application] = await db.insert(applications).values({ owner, state:'approved', files:{}, profile:{ kind:'HTX', name, province, publicStory:'Câu chuyện đã duyệt', publicRegion:'Huế', publicPhoto:'hills', bank:'BANK-PRIVATE' } }).returning();
    const [shop] = await db.insert(shops).values({ owner, registration:randomUUID(), application:application.id, activatedAt:new Date() }).returning();
    const view = await ctx.newPage();
    await view.goto('/khong-gian');
    await view.getByLabel('Vai trò và phạm vi').selectOption(`CooperativeManager:cooperative:${shop.id}`);
    await view.getByRole('button',{name:'Chuyển vai trò'}).click();
    await expect(view.getByText('Vai trò hiện tại: CooperativeManager')).toBeVisible();
    await view.goto('/ho-so-san-xuat');
    return { view, shop, owner };
  }
  async function submit(view: Page, button: string) {
    await Promise.all([
      view.waitForResponse((response) => response.request().method() === 'POST' && response.url().includes('/ho-so-san-xuat'), { timeout: 8000 }),
      view.getByRole('button', { name:button, exact:true }).click({ timeout: 5000 }),
    ]);
    await expect(view.getByRole('status')).toBeVisible();
  }
  try {
    const producer = await actor(context);
    const a = await cooperative('HTX Sông Hương');
    const b = await cooperative('HTX Phú Xuân');
    const outside = await cooperative('HTX Ngoài Tỉnh', '01');
    await page.goto('/ho-so-san-xuat');
    await submit(page,'Bật vai trò Producer');
    await expect(page.getByText('Chưa có nơi sản xuất đã xác nhận.')).toBeVisible();
    await page.getByRole('combobox',{name:'HTX',exact:true}).selectOption(a.shop.id);
    const draft = a.view.getByRole('form',{name:'Nhập hộ'});
    await draft.getByLabel('Mã Producer').fill(producer);
    await draft.getByLabel('Tỉnh/thành sản xuất').selectOption('46');
    await draft.getByLabel('Địa chỉ sản xuất').fill('Vườn mẫu Phú Xuân');
    await submit(a.view,'Gửi bản nháp');
    await expect(a.view.getByRole('status')).toContainText('Thiếu quyền nhập hộ');
    await submit(page,'Cho phép nhập hộ');
    await expect(page.getByText(/Quyền nhập hộ · Đã cho phép/)).toBeVisible();
    await draft.getByLabel('Mã Producer').fill(producer);
    await draft.getByLabel('Tỉnh/thành sản xuất').selectOption('46');
    await draft.getByLabel('Địa chỉ sản xuất').fill('Vườn mẫu Phú Xuân');
    await submit(a.view,'Gửi bản nháp');
    await expect(a.view.getByRole('status')).toHaveText('Đã cập nhật.');
    await expect(a.view.getByText('Vườn mẫu Phú Xuân · Huế')).toBeVisible();
    await expect(a.view.getByRole('button',{name:'Xác nhận bản nháp'})).toHaveCount(0);
    await page.reload();
    await expect(page.getByText('Chưa có nơi sản xuất đã xác nhận.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Xác nhận bản nháp' })).toBeVisible();
    await submit(page,'Xác nhận bản nháp');
    await expect(page.getByText('Nơi sản xuất: Vườn mẫu Phú Xuân · Huế')).toBeVisible();
    for (const htx of [a,b]) {
      await page.getByRole('combobox',{name:'HTX',exact:true}).selectOption(htx.shop.id);
      await submit(page,'Gửi yêu cầu liên kết');
      await expect.poll(async () => (await db.select().from(cooperativeRecords).where(eq(cooperativeRecords.producer, producer)))
        .some((row) => row.cooperative === htx.shop.id && row.kind === 'membership' && row.status === 'pending')).toBe(true);
      await htx.view.reload();
      await expect(htx.view.getByRole('button', { name: 'Chấp nhận liên kết' })).toBeVisible();
    }
    await page.getByRole('combobox',{name:'HTX',exact:true}).selectOption(outside.shop.id);
    await submit(page, 'Gửi yêu cầu liên kết');
    await expect.poll(async () => (await db.select().from(cooperativeRecords).where(eq(cooperativeRecords.producer, producer)))
      .some((row) => row.cooperative === outside.shop.id && row.kind === 'membership' && row.status === 'pending')).toBe(true);
    await outside.view.reload();
    await submit(outside.view, 'Chấp nhận liên kết');
    await expect(outside.view.getByRole('status')).toContainText('phải cùng tỉnh/thành');
    await Promise.all([submit(a.view,'Chấp nhận liên kết'),submit(b.view,'Chấp nhận liên kết')]);
    const rows = await db.select().from(cooperativeRecords).where(eq(cooperativeRecords.producer,producer));
    expect(rows.filter((r) => r.kind === 'membership' && r.status === 'active')).toHaveLength(1);
    await page.reload();
    await expect(page.getByText(/Liên kết · Đang liên kết/)).toBeVisible();
    await page.screenshot({ path:info.outputPath('producer-membership.png'), fullPage:true });
    await submit(page, 'Kết thúc liên kết');
    await expect(page.getByText(/Liên kết · Đã rời HTX/)).toBeVisible();
    await db.insert(applications).values({ owner:a.owner, state:'pending', files:{}, profile:{ name:'Bản sửa CHỜ DUYỆT', bank:'BANK-PENDING' } });
    await context.clearCookies();
    const [batch]=await db.insert(checkoutBatches).values({owner:a.owner,key:randomUUID(),request:'T53'}).returning();
    const snapshot={address:'Mẫu',province:'46',service:'standard',eta:new Date().toISOString(),
      goods:10000,fee:0,commissionBasisPoints:300,method:'vietqr' as const,lines:[]};
    const [late]=await db.insert(checkoutOrders).values(['cancelled','allocated','expired'].map(status=>({
      batch:batch.id,shop:a.shop.id,total:10000,snapshot,status,
      sellerConfirmedAt:status==='allocated'?new Date():null
    }))).returning();
    await db.insert(dispatchEvents).values({order:late.id,key:'timeout',kind:'timeout',at:new Date(),message:'Quá hạn'});
    const cancellation=page.getByText('Hủy do quá hạn xác nhận · 50% (1/2)',{exact:true});
    await page.goto(`/gian-hang/${a.shop.id}`);
    await expect(cancellation).toBeVisible();
    await expect(page.getByText('Gian hàng mới')).toBeVisible();
    await expectImageWithinCard(page, 'Ảnh gian hàng đã duyệt');
    await page.getByRole('link',{name:'Câu chuyện HTX'}).click();
    await expectImageWithinCard(page, 'Ảnh HTX đã duyệt');
    await expect(cancellation).toBeVisible();
    await expect(page.getByRole('heading',{name:'HTX Sông Hương'})).toBeVisible();
    await expect(page.getByText('Câu chuyện đã duyệt')).toBeVisible();
    expect(await page.content()).not.toMatch(/BANK-PRIVATE|BANK-PENDING|Bản sửa CHỜ DUYỆT/);
    await page.screenshot({ path:info.outputPath('cooperative-public.png'), fullPage:true });
    await db.update(shops).set({ activatedAt:new Date(Date.now()-31*86_400_000) }).where(eq(shops.id,a.shop.id));
    await page.goto(`/gian-hang/${a.shop.id}`);
    await expect(page.getByText('Gian hàng mới')).toHaveCount(0);
  } finally { await Promise.all(contexts.map((ctx) => ctx.close())); await close(); }
});
