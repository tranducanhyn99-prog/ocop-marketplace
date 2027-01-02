import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { connectDb } from '../../src/server/db';
import { applications, checkoutOrders, deliveryRoutes, editorialContent, inventoryLots, productCertificates, products, productSkus, productViews, shops, users } from '../../src/server/schema';

function testDb() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  return connectDb(url);
}

test('điều hướng trang chủ và trạng thái không có dữ liệu công bố', async ({ page, isMobile }, info) => {
  const { db, close } = testDb();
  const [catalog, articles, orders] = await Promise.all([db.select().from(products).limit(1), db.select().from(editorialContent).limit(1), db.select().from(checkoutOrders).limit(1)]);
  await close();
  test.skip(Boolean(catalog.length || articles.length || orders.length), 'Empty-state case requires a fresh dedicated database.');
  await page.goto('/');
  const shelf = page.getByRole('region', { name: 'Khám phá danh mục đã công bố' });
  // This case requires a fresh, seeded test database with no public catalog or articles.
  await expect(shelf.getByRole('heading', { name: 'Đang vào mùa' })).toHaveCount(0);
  await expect(shelf.getByRole('heading', { name: 'OCOP 3 sao còn hiệu lực' })).toHaveCount(0);
  await expect(shelf.getByRole('heading', { name: 'Sản phẩm bán chạy' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Bài viết' })).toHaveCount(0);
  for (const [name, href] of [['Danh mục', '/tim-kiem'], ['OCOP', '/tim-kiem?stars=all'], ['Bộ sưu tập', '/bo-suu-tap'], ['Hợp tác xã', '/tim-kiem?group=cooperative']] as const) {
    const link = page.getByRole('navigation', { name: 'Khám phá' }).getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', href);
    await link.click();
    await expect(page).toHaveURL(new RegExp(href.replace(/[?]/g, '\\?') + '$'));
    await page.goto('/');
  }
  await expect(page.getByRole('link', { name: 'Địa chỉ', exact: true })).toHaveAttribute('href', '/dia-chi');
  const cartNav = isMobile ? 'Điều hướng điện thoại' : 'Tài khoản và giỏ hàng';
  await expect(page.getByRole('navigation', { name: cartNav }).getByRole('link', { name: 'Giỏ hàng', exact: true })).toHaveAttribute('href', '/dat-hang');
  await expect(shelf.getByRole('link', { name: 'Khám phá HTX' })).toHaveAttribute('href', '/tim-kiem?group=cooperative');
  const bottom = page.locator('.home-bottom');
  for (const name of ['Trang chủ', 'Khám phá', 'Giỏ hàng', 'Thông báo', 'Tài khoản']) await expect(bottom.getByRole('link', { name, exact: true, includeHidden: true })).toHaveCount(1);
  const footer = page.getByRole('contentinfo');
  await footer.getByRole('link', { name: 'Hỗ trợ và câu hỏi thường gặp' }).click();
  await expect(page).toHaveURL(/\/bo-suu-tap$/);
  await page.goto('/');
  await footer.getByRole('link', { name: 'Liên hệ mô phỏng' }).click();
  await expect(page).toHaveURL(/\/lien-he$/);
  await expect(page.getByRole('heading', { name: 'Liên hệ mô phỏng' })).toBeVisible();
  await expect(page.getByText('Không có thông tin nào được gửi đi.')).toBeVisible();
  await page.getByLabel('Nội dung cần hỗ trợ').fill('Tôi cần hỗ trợ về đơn hàng');
  await page.getByRole('button', { name: 'Xem nội dung mô phỏng' }).click();
  await expect(page.getByRole('status')).toContainText('Tôi cần hỗ trợ về đơn hàng');
  await page.screenshot({ path: info.outputPath('lien-he-mo-phong.png'), fullPage: true });
  await page.goto('/');
  await page.screenshot({ path: info.outputPath('trang-chu-rong.png'), fullPage: true });
});

test('tìm theo địa chỉ hỗ trợ và không hỗ trợ; OCOP hết hạn không hiện', async ({ page }, info) => {
  const { db, close } = testDb();
  const [owner] = await db.insert(users).values({ email: `${randomUUID()}@example.org`, verified: true, producer: true }).returning();
  const [application] = await db.insert(applications).values({ owner: owner.id, state: 'approved', profile: { name: 'Gian hàng thử T36', province: '46' }, files: {} }).returning();
  const [shop] = await db.insert(shops).values({ owner: owner.id, registration: randomUUID(), application: application.id }).returning();
  const title = `01 Đặc sản T36 ${randomUUID().slice(0, 8)}`;
  const draft = { name: title, category: 'Nông sản', tags: '', origin: 'Đắk Lắk', storage: 'Khô', ingredients: 'Hạt', process: 'Sấy', season: 'Đang vào mùa', photo: '' } as const;
  const [product] = await db.insert(products).values({ shop: shop.id, producer: owner.id, draft, published: draft, confirmed: true }).returning();
  const [sku] = await db.insert(productSkus).values({ product: product.id, shop: shop.id, code: randomUUID(), price: 50000, package: 'Gói', grams: 250 }).returning();
  await db.insert(inventoryLots).values({ sku: sku.id, code: 'T36', quantity: 10 });
  await db.insert(deliveryRoutes).values({ shop: shop.id, province: '46', service: 'standard', hours: 24, baseFee: 10000, feePerKg: 0 });
  const [certificate] = await db.insert(productCertificates).values({ product: product.id, certificate: randomUUID(), stars: 3, startsAt: new Date(Date.now() - 86400000 * 2), expiresAt: new Date(Date.now() + 86400000 * 2) }).returning();
  try {
    await page.goto('/');
    const shelf = page.getByRole('region', { name: 'Khám phá danh mục đã công bố' });
    const ocop = shelf.locator('article').filter({ has: page.getByRole('heading', { name: 'OCOP 3 sao còn hiệu lực' }) });
    await ocop.getByRole('link', { name: title }).press('Enter');
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.getByRole('link', { name: '← Trang chủ' }).click();
    await expect(page).toHaveURL('/');
    await page.goto('/bo-suu-tap');
    const hue = page.locator('article').filter({ has: page.getByRole('heading', { name: 'Quà từ Huế' }) });
    await hue.getByRole('link', { name: title }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.reload();
    await page.getByRole('link', { name: '← Bộ sưu tập' }).click();
    await expect(page).toHaveURL('/bo-suu-tap#qua-tu-hue');
    const filtered = '/tim-kiem?' + new URLSearchParams({ q: title, destination: '46' });
    await page.goto(filtered);
    await page.getByRole('link', { name: title }).click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.getByRole('button', { name: 'Cập nhật phí và số lượng' }).click();
    await expect(page).toHaveURL(url => url.searchParams.get('sku') === sku.id);
    await page.getByRole('link', { name: '← Kết quả tìm kiếm' }).click();
    await expect(page).toHaveURL(filtered);
    await page.goto(`/san-pham/${product.id}?back=${encodeURIComponent('https://example.org')}`);
    await expect(page.getByRole('link', { name: '← Bộ sưu tập' })).toHaveAttribute('href', '/bo-suu-tap');
    await page.goto('/');
    await ocop.screenshot({ path: info.outputPath('ocop-con-han.png') });
    await db.update(productCertificates).set({ expiresAt: new Date(Date.now() - 86400000) }).where(eq(productCertificates.id, certificate.id));
    await page.reload();
    await expect(shelf.getByRole('link', { name: title })).toHaveCount(0);
    await page.screenshot({ path: info.outputPath('ocop-het-han.png'), fullPage: true });
    await db.update(productCertificates).set({ expiresAt: new Date(Date.now() + 86400000 * 2) }).where(eq(productCertificates.id, certificate.id));
    for (const [destination, supported] of [['46', true], ['01', false]] as const) {
      await page.goto('/');
      await page.getByLabel('Tìm đặc sản').fill(title);
      await page.getByLabel('Giao được đến').selectOption(destination);
      await page.getByRole('button', { name: 'Tìm kiếm' }).click();
      await expect(page.getByLabel('Giao được đến')).toHaveValue(destination);
      await expect(page.getByRole('link', { name: title, exact: true })).toHaveCount(supported ? 1 : 0);
      if (!supported) await expect(page.getByRole('status')).toHaveText('Không tìm thấy kết quả.');
      await page.screenshot({ path: info.outputPath(supported ? 'dia-chi-ho-tro.png' : 'dia-chi-khong-ho-tro.png'), fullPage: true });
    }
  } finally {
    await db.delete(productCertificates).where(eq(productCertificates.id, certificate.id));
    await db.delete(inventoryLots).where(eq(inventoryLots.sku, sku.id));
    await db.delete(deliveryRoutes).where(eq(deliveryRoutes.shop, shop.id));
    await db.delete(productSkus).where(eq(productSkus.id, sku.id));
    await db.delete(productViews).where(eq(productViews.product, product.id));
    await db.delete(products).where(eq(products.id, product.id));
    await db.delete(shops).where(eq(shops.id, shop.id));
    await db.delete(applications).where(eq(applications.id, application.id));
    await db.delete(users).where(eq(users.id, owner.id));
    await close();
  }
});
