import jsQR from 'jsqr';
import { expect, type Page } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue, type DB } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import {
  shops,
  users,
  customerAddresses,
  phoneChecks,
  deliveryRoutes,
  products,
  productSkus,
} from '../../src/server/schema';

export function testPool() {
  const url = process.env.TEST_DATABASE_URL;
  if (
    !url ||
    url !== process.env.DATABASE_URL ||
    !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)
  )
    throw Error('Dedicated test database required');
  return connectDb(url);
}
export async function account(db: DB, platform?: string) {
  return (
    await db
      .insert(users)
      .values({ email: crypto.randomUUID() + '@example.org', verified: true, platform })
      .returning()
  )[0];
}
export async function session(db: DB, page: Page, baseURL: string, id: string, role = 'Customer:self:' + id) {
  const cookie = { url: baseURL, httpOnly: true };
  await page.context().addCookies([
    { ...cookie, name: 'mv-session', value: await issue(db, id, 'session') },
    { ...cookie, name: 'mv-active-role', value: role },
  ]);
}
export async function customer(db: DB) {
  const buyer = await account(db);
  await db
    .insert(customerAddresses)
    .values({ owner: buyer.id, category: 'Nhà riêng', address: 'Địa chỉ mô phỏng, Huế', province: '46' });
  await db.insert(phoneChecks).values({ owner: buyer.id, phone: '0900000000', verifiedAt: new Date() });
  return buyer;
}
export async function catalogFor(db: DB, shop: string, seller: string) {
  await db
    .insert(deliveryRoutes)
    .values({ shop, province: '46', service: 'standard', hours: 6, baseFee: 0, feePerKg: 0 });
  const key = crypto.randomUUID().slice(0, 10);
  return Promise.all(
    ['Dâu', 'Cà phê', 'Mật ong'].map(async (name, i) => {
      const content = {
        maxDeliveryHours: i === 0 ? 24 : 48,
        name: name + ' ' + key,
        category: i === 0 ? ('Nông sản' as const) : ('Đồ uống' as const),
        tags: '',
        origin: 'Huế',
        storage: 'Khô',
        ingredients: 'Mẫu',
        process: 'Mẫu',
        season: 'Đang vào mùa' as const,
        photo: '' as const,
      };
      const [product] = await db
        .insert(products)
        .values({ shop, producer: seller, draft: content, published: content })
        .returning();
      const [sku] = await db
        .insert(productSkus)
        .values({
          shop,
          product: product.id,
          code: 'SKU-' + key.toUpperCase() + i,
          price: [230000, 120000, 200000][i],
          package: 'Hộp',
          grams: 500,
        })
        .returning();
      return { product, sku };
    }),
  );
}
export async function cooperative(db: DB, page: Page, url: string) {
  const seller = await account(db),
    mod = await account(db, 'Moderator');
  const registration = crypto.randomUUID(),
    name = 'HTX thử ' + registration.slice(0, 8);
  const login = (id: string, role?: string) => session(db, page, url, id, role);
  await login(seller.id);
  await page.goto('/ban-hang');
  await page.locator('select[name=kind]').selectOption('HTX');
  await page.locator('select[name=province]').selectOption('46');
  for (const [k, v] of Object.entries({
    name,
    registration,
    agent: 'An',
    place: 'Huế',
    bank: 'demo',
    members: 'An, Bình',
  }))
    await page.locator('input[name=' + k + ']').fill(v);
  await page
    .locator('input[name=origin]')
    .setInputFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') });
  await page
    .locator('input[name=photo]')
    .setInputFiles({ name: 'demo.png', mimeType: 'image/png', buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW9sAAAAASUVORK5CYII=',
      'base64',
    ) });
  await page.locator('select[name=direct]').selectOption('yes');
  await page.getByText('Gửi xét duyệt', { exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Chờ duyệt');
  await login(mod.id, 'Moderator:platform:');
  await page.goto('/kiem-duyet');
  const card = page.locator('article').filter({ hasText: name });
  await card.getByLabel('Lý do').fill('Hồ sơ mô phỏng đã đối chiếu');
  await card.locator('button[value=approved]').click();
  await expect(card).toHaveCount(0);
  const [shop] = await db.select().from(shops).where(eq(shops.owner, seller.id));
  const members = [await account(db), await account(db)];
  for (const member of members) {
    await login(member.id);
    await page.goto('/ho-so-san-xuat');
    await page.getByText('Bật vai trò Producer').click();
    await page.getByLabel('Tỉnh/thành sản xuất').selectOption('46');
    await page.getByLabel('Địa chỉ sản xuất').fill('Vườn thử Huế');
    await page.getByText('Lưu nơi sản xuất').click();
    await expect(page.getByText(/Nơi sản xuất: Vườn thử/)).toBeVisible();
    await page.getByRole('combobox', { name: 'HTX', exact: true }).selectOption(shop.id);
    await page.getByText('Gửi yêu cầu liên kết').click();
    await expect(page.getByText(/Liên kết ·/)).toBeVisible();
    await login(seller.id, 'CooperativeManager:cooperative:' + shop.id);
    await page.goto('/ho-so-san-xuat');
    await page.getByText('Chấp nhận liên kết').click();
    await expect(page.getByText(/Liên kết · Đang liên kết/).filter({ hasText: member.id })).toBeVisible();
  }
  const catalog = await catalogFor(db, shop.id, seller.id);
  await login(mod.id, 'Moderator:platform:');
  await page.goto('/xac-minh-ocop');
  await page.getByRole('combobox', { name: 'Sản phẩm', exact: true }).selectOption(catalog[0].product.id);
  await page.getByLabel('Số chứng nhận').fill('DEMO-' + registration.slice(0, 10));
  await page.getByLabel('Ngày bắt đầu').fill(new Date(Date.now() - 86400000).toISOString().slice(0, 10));
  await page.getByLabel('Hiệu lực đến ngày').fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  await page.getByLabel('Căn cứ xác minh').fill('Chứng nhận và chủ thể giả lập đã đối chiếu');
  await page.getByText('Lưu xác minh').click();
  await expect(page.getByRole('status')).toHaveText('Đã cập nhật chứng nhận.');
  await login(seller.id, 'Seller:shop:' + shop.id);
  for (const [index, { sku }] of catalog.entries()) {
    const member = members[index === 0 ? 0 : 1];
    await page.goto('/kho-hang?sku=' + sku.id);
    const stock = page.getByRole('form', { name: 'Nhập lô', exact: true });
    await stock.getByLabel('Mã lô').fill('LO-' + sku.code);
    await stock.getByLabel('Số lượng').fill('6');
    await stock.getByLabel('Người sản xuất của lô').selectOption(member.id);
    await stock.getByLabel('Lý do').fill('Nhập thử');
    await stock.getByRole('button', { name: 'Nhập lô' }).click();
    await expect(page.getByText('Trang truy xuất LO-' + sku.code)).toBeVisible();
  }
  return { seller, shop, catalog, members };
}

// Rasterize the public SVG in Chromium and follow only the verified local path.
export async function scanQr(page: Page, id: string) {
  const href = await page.getByRole('link', { name: 'Mở mã QR của lô' }).getAttribute('href');
  expect(href).toBe('/truy-xuat/' + id + '/qr');
  const rgba = await page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 360;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(img, 0, 0, 360, 360);
    const bytes = ctx.getImageData(0, 0, 360, 360).data;
    let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  }, href!);
  const decoded = jsQR(new Uint8ClampedArray(Buffer.from(rgba, 'base64')), 360, 360);
  expect(decoded?.data).toBe(new URL('/truy-xuat/' + id, page.url()).href);
  await page.goto(decoded!.data);
  await expect(page.getByRole('heading', { name: /Truy xuất lô/ })).toBeVisible();
}
