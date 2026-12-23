import { eq } from 'drizzle-orm';
import { test, expect } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import {
  users,
  shops,
  applications,
  products,
  productViews,
  productSkus,
  inventoryLots,
  deliveryRoutes,
  productionSteps,
} from '../../src/server/schema';

test('A · verified lot, SKU quote, bookmark, follow and public Q&A', async ({
  page,
  context,
  baseURL,
}, info) => {
  test.setTimeout(60000);
  const url = process.env.TEST_DATABASE_URL;
  if (
    !url ||
    url !== process.env.DATABASE_URL ||
    !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)
  )
    throw Error('Cần DB test riêng');
  const { db, close } = connectDb(url);
  try {
    const [owner, customer, admin, mod] = await db
      .insert(users)
      .values(
        [null, null, 'Admin', 'Moderator'].map((platform) => ({
          email: crypto.randomUUID() + '@example.org',
          verified: true,
          producer: true,
          platform,
        })),
      )
      .returning();
    const [app] = await db
      .insert(applications)
      .values({
        owner: owner.id,
        state: 'approved',
        profile: {
          name: 'HTX Cao Nguyên',
          province: '68',
          kind: 'HTX',
          publicStory: 'Từ những luống dâu trên cao nguyên Lâm Đồng.',
          publicRegion: 'Đà Lạt',
        },
        files: {},
      })
      .returning();
    const [shop] = await db
      .insert(shops)
      .values({ owner: owner.id, application: app.id, registration: crypto.randomUUID() })
      .returning();
    const data = {
      name: 'Dâu tây Đà Lạt',
      origin: 'Đà Lạt',
      category: 'Nông sản',
      tags: '',
      storage: 'Nơi thoáng mát',
      ingredients: 'Dâu tây',
      process: 'Thu hái và đóng hộp trong ngày',
      season: 'Đang vào mùa',
      photo: 'dau',
      maxDeliveryHours: 24,
    } as const;
    const [p] = await db
      .insert(products)
      .values({
        shop: shop.id,
        producer: owner.id,
        draft: data,
        published: data,
        reviewState: 'approved',
        confirmed: true,
      })
      .returning();
    const skus = await db
      .insert(productSkus)
      .values(
        [250, 500].map((grams) => ({
          shop: shop.id,
          product: p.id,
          code: 'DAU' + grams,
          package: 'Hộp',
          grams,
          price: grams * 180,
        })),
      )
      .returning();
    const [lot] = await db
      .insert(inventoryLots)
      .values(
        skus.map((s) => ({
          sku: s.id,
          producer: owner.id,
          code: 'DL-01',
          quantity: 4,
          expiresAt: new Date(Date.now() + 72 * 3600000),
        })),
      )
      .returning();
    await db
      .insert(deliveryRoutes)
      .values({ shop: shop.id, province: '68', service: 'standard', baseFee: 15000, feePerKg: 5000, hours: 6 });
    const [step] = await db
      .insert(productionSteps)
      .values({
        lot: lot.id,
        producer: owner.id,
        actor: owner.id,
        description: 'Đóng gói tại vườn',
        day: '2026-01-01',
        made: '2026-01-01',
        region: 'Đà Lạt',
        alias: 'Vườn Đồi',
        fileKey: 'private-file',
        visible: true,
        assisted: false,
        state: 'confirmed',
      })
      .returning();
    const login = async (id: string, role: string) => {
      await context.clearCookies();
      await context.addCookies([
        { name: 'mv-session', value: await issue(db, id, 'session'), url: baseURL!, httpOnly: true },
        { name: 'mv-active-role', value: role, url: baseURL!, httpOnly: true },
      ]);
    };
    const shot = async (ticket: number) => {
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBeTruthy();
      await page.screenshot({ path: info.outputPath('T' + ticket + '.png'), fullPage: false });
    };
    await page.goto('/truy-xuat/' + lot.id);
    await expect(page.getByText('Đóng gói tại vườn', { exact: false })).toBeVisible();
    expect((await page.request.get('/api/minh-chung?kind=step&id=' + step.id)).status()).toBe(404);
    await shot(29);
    await login(admin.id, 'Admin:platform:');
    await page.goto('/danh-muc');
    await expect(page.getByRole('heading', { name: 'Quản lý ngành hàng' })).toBeVisible();
    await shot(19);
    await login(mod.id, 'Moderator:platform:');
    await page.goto('/duyet-san-pham');
    await expect(page.getByRole('heading', { name: 'Duyệt sản phẩm', exact: true })).toBeVisible();
    await shot(22);
    await login(owner.id, 'Producer:self:' + owner.id);
    await page.goto('/nhat-ky-lo');
    await expect(page.getByText('Đóng gói tại vườn')).toBeVisible();
    await shot(27);
    await login(owner.id, 'Seller:shop:' + shop.id);
    await page.goto('/ho-so-ocop');
    await expect(page.getByRole('heading', { name: 'Hồ sơ OCOP' })).toBeVisible();
    await shot(24);
    await page.goto('/vung-giao');
    await expect(page.getByLabel('Điểm lấy hàng')).toBeVisible();
    await shot(26);
    await login(customer.id, 'Customer:self:' + customer.id);
    await page.goto('/tim-kiem?destination=68&sort=priceAsc&q=dâu');
    await expect(page.getByRole('link', { name: data.name }).first()).toBeVisible();
    await shot(33);
    const path = '/san-pham/' + p.id;
    const views=()=>db.$count(productViews,eq(productViews.product,p.id));
    const before=await views();
    await page.goto(path + '?sku=' + skus[0].id);
    await expect.poll(views).toBe(before+1);
    await page.getByRole('link', { name: 'Hộp · 500 g' }).click();
    await expect(page.getByText('90.000 đ', { exact: true })).toBeVisible();
    await page.getByLabel('Giao đến').selectOption('68');
    await page.getByRole('button', { name: 'Cập nhật phí và số lượng' }).click();
    await expect(page.getByText(/Phí mô phỏng 20.000/)).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(31);
    await page.getByRole('button', { name: 'Lưu yêu thích' }).click();
    await expect(page.getByRole('button', { name: 'Bỏ yêu thích' })).toBeVisible();
    await page.getByRole('button', { name: 'Theo dõi gian hàng' }).click();
    await expect(page.getByRole('button', { name: 'Bỏ theo dõi' })).toBeVisible();
    await page.getByLabel('Câu hỏi công khai').fill('Dâu được hái khi nào?');
    await page.getByRole('button', { name: 'Gửi câu hỏi' }).click();
    await expect(page.getByText('Dâu được hái khi nào?')).toBeVisible();
    await page.goto('/yeu-thich');
    await expect(page.getByRole('link', { name: data.name })).toBeVisible();
    await shot(35);
    await login(owner.id, 'Seller:shop:' + shop.id);
    await page.goto(path);
    await page.getByLabel('Phản hồi của gian hàng').fill('Hái trong ngày.');
    await page.getByRole('button', { name: 'Trả lời' }).click();
    await expect(page.getByText(/Đã phản hồi 1\/1/)).toBeVisible();
    await context.clearCookies();
    await page.goto(path);
    await expect(page.getByText(/Hái trong ngày\./)).toBeVisible();
  } finally {
    await close();
  }
});
