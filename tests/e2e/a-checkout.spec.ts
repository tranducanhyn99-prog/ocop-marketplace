import { test, expect } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import {
  users,
  shops,
  applications,
  products,
  productSkus,
  inventoryLots,
  deliveryRoutes,
  checkoutOrders,
  phoneChecks,
  customerAddresses,
} from '../../src/server/schema';
import { eq, inArray } from 'drizzle-orm';
test('A · two stores, guest cart, buy now, destination, stale price, COD and separate payment', async ({
  page,
  context,
  baseURL,
}, info) => {
  test.setTimeout(90000);
  const url = process.env.TEST_DATABASE_URL;
  if (
    !url ||
    url !== process.env.DATABASE_URL ||
    !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)
  )
    throw Error('Cần DB test riêng');
  const { db, close } = connectDb(url);
  try {
    const [buyer, a, b] = await db
      .insert(users)
      .values([1, 2, 3].map(() => ({ email: crypto.randomUUID() + '@example.org', verified: true })))
      .returning();
    const addresses = await db
      .insert(customerAddresses)
      .values(
        ['46', '48'].map((province, i) => ({
          owner: buyer.id,
          province,
          address: 'Địa chỉ mẫu ' + province,
          category: 'Nhà riêng',
          isDefault: !i,
        })),
      )
      .returning();
    await db.insert(phoneChecks).values({ owner: buyer.id, phone: '0900000000', verifiedAt: new Date() });
    const stores: (typeof shops.$inferSelect)[] = [];
    for (const [index, u] of [a, b].entries()) {
      const [app] = await db
        .insert(applications)
        .values({
          owner: u.id,
          state: 'approved',
          profile: { name: index ? 'Vườn B' : 'HTX A', province: '46' },
          files: {},
        })
        .returning();
      const [shop] = await db
        .insert(shops)
        .values({ owner: u.id, application: app.id, registration: crypto.randomUUID() })
        .returning();
      stores.push(shop);
      await db.insert(deliveryRoutes).values(
        ['46', '48'].map((province) => ({
          shop: shop.id,
          province,
          service: 'standard',
          hours: province === '46' ? 4 : 36,
          baseFee: 0,
          feePerKg: 0,
        })),
      );
    }
    const items = [];
    for (const [i, name] of ['Dâu tươi', 'Cà phê', 'Mật ong', 'Trà sen', 'Mè xửng'].entries()) {
      const shop = stores[i >= 3 ? 1 : 0].id;
      const data = {
        name,
        category: 'Nông sản',
        origin: 'Huế',
        tags: '',
        ingredients: name,
        process: 'Đóng gói',
        season: 'Đang vào mùa',
        photo: '',
        shippingClass: i === 0 ? 'fresh' : 'regular',
        storage: 'Khô',
        maxDeliveryHours: i === 0 ? 24 : 48,
      } as const;
      const [product] = await db
        .insert(products)
        .values({
          shop,
          producer: i >= 3 ? b.id : a.id,
          draft: data,
          published: data,
          confirmed: true,
          reviewState: 'approved',
        })
        .returning();
      const [sku] = await db
        .insert(productSkus)
        .values({
          shop,
          product: product.id,
          price: [230000, 120000, 200000, 70000, 45000][i],
          code: 'SP' + i,
          grams: 500,
          package: 'Hộp',
        })
        .returning();
      await db.insert(inventoryLots).values({ sku: sku.id, quantity: 5, code: 'LO-' + i });
      items.push(sku);
      await page.goto('/san-pham/' + product.id);
      await page.getByRole('button', { name: 'Thêm vào giỏ đã công bố' }).click();
      await expect(page.getByRole('link', { name: /Đã thêm/ })).toBeVisible();
    }
    await page.getByText('Mua ngay', { exact: true }).click();
    await expect(page.getByText('Sản phẩm mua ngay')).toBeVisible({ timeout: 2500 });
    await expect(page.getByText('Dâu tươi', { exact: false })).toHaveCount(0);
    await page.goto('/dat-hang');
    await expect(page.getByText('HTX A', { exact: true })).toBeVisible();
    await expect(page.getByText('Vườn B', { exact: true })).toBeVisible();
    await page.getByRole('checkbox', { name: /^Chọn Mè xửng/ }).uncheck();
    await page.getByRole('link', { name: 'Đăng nhập để đặt hàng' }).click();
    await expect(page).toHaveURL(/tai-khoan/);
    const login = async (user: string, role: string) => {
      await context.clearCookies();
      await context.addCookies([
        { name: 'mv-session', value: await issue(db, user, 'session'), url: baseURL!, httpOnly: true },
        { name: 'mv-active-role', value: role, url: baseURL!, httpOnly: true },
      ]);
    };
    await login(buyer.id, 'Customer:self:' + buyer.id);
    await page.goto('/dat-hang');
    await page.getByLabel('Địa chỉ đã lưu').selectOption(addresses[1].id);
    const preview = page.getByRole('button', { name: 'Xem đơn dự kiến' });
    const shopA = page.getByRole('checkbox', { name: 'Chọn cả gian hàng HTX A' });
    const shopB = page.getByRole('checkbox', { name: 'Chọn cả gian hàng Vườn B' });
    const sesame = page.getByRole('checkbox', { name: /^Chọn Mè xửng/ });
    await expect(shopA).toBeChecked();
    await expect(shopB).toBeChecked({ indeterminate: true });
    await expect(sesame).not.toBeChecked();
    await shopA.uncheck();
    await shopB.check();
    await shopB.uncheck();
    await expect(preview).toBeDisabled();
    await shopA.check();
    await shopB.check();
    await sesame.uncheck();
    await expect(shopB).toBeChecked({ indeterminate: true });
    await expect(page.getByText('Tạm tính đã chọn 620.000 đ')).toBeVisible();
    await page.getByLabel('Dịch vụ giao').selectOption('express');
    await preview.click();
    await expect(page.getByText(/Vẫn giữ trong giỏ/)).toHaveCount(4);
    await expect(page.getByRole('button',{name:'Xác nhận đặt hàng'})).toBeDisabled();
    await page.getByLabel('Dịch vụ giao').selectOption('standard');
    await preview.click();
    await expect(page.getByText(/Vẫn giữ trong giỏ/)).toBeVisible();
    await page.getByLabel('Địa chỉ đã lưu').selectOption(addresses[0].id);
    await preview.click();
    await expect(page.getByText(/Tổng 320.000/)).toBeVisible();
    await expect(page.getByText(/Tổng 230.000/)).toBeVisible();
    await expect(page.getByText(/Tổng 70.000/)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Đơn dự kiến' })).toBeVisible();
    await sesame.check();
    await expect(page.getByRole('heading', { name: 'Đơn dự kiến' })).toHaveCount(0);
    await sesame.uncheck();
    await preview.click();
    await expect(page.getByText(/Tổng 70.000/)).toBeVisible();
    await expect(page.getByText(/Giao dự kiến trong 16 giờ/)).toHaveCount(1);
    await expect(page.getByText(/Giao dự kiến trong 52 giờ/)).toHaveCount(2);
    const confirm = page.getByRole('button', { name: 'Xác nhận đặt hàng' });
    await db.update(productSkus).set({ price: 71000 }).where(eq(productSkus.id, items[3].id));
    await confirm.click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('đã thay đổi');
    const rows = () =>
      db
        .select()
        .from(checkoutOrders)
        .where(
          inArray(
            checkoutOrders.shop,
            stores.map((x) => x.id),
          ),
        );
    expect(await rows()).toHaveLength(0);
    await db.update(inventoryLots).set({ quantity: 0 }).where(eq(inventoryLots.sku, items[1].id));
    await confirm.click();
    await expect(page.getByText(/Cà phê.*Vẫn giữ trong giỏ/)).toBeVisible();
    expect(await rows()).toHaveLength(0);
    await db.update(inventoryLots).set({ quantity: 5 }).where(eq(inventoryLots.sku, items[1].id));
    await preview.click();
    await expect(page.getByText(/Tổng 320.000/)).toBeVisible();
    await page.locator('article').filter({ hasText: 'Trà sen' }).getByRole('combobox').selectOption('vietqr');
    await page.screenshot({ path: info.outputPath('two-stores.png'), fullPage: true });
    await confirm.click();
    await expect(page).toHaveURL(/don-hang/);
    const orders = await rows();
    expect(orders).toHaveLength(3);
    expect(
      orders
        .filter((o) => o.status === 'held_cod' && !o.captured)
        .map((o) => o.total)
        .sort(),
    ).toEqual([230000, 320000]);
    expect(orders.find((o) => o.status === 'held_online')?.total).toBe(71000);
    await expect(page.getByText(/COD cần thu/)).toHaveCount(2);
    await page.screenshot({ path: info.outputPath('cod.png'), fullPage: true });
    await page.goto('/dat-hang');
    await expect(page.getByRole('spinbutton', { name: /^Mè xửng/ })).toHaveValue('1');
    await expect(page.getByRole('spinbutton')).toHaveCount(1);
    await login(b.id, 'Customer:self:' + b.id);
    await page.goto('/dat-hang');
    await expect(page.getByText('Giỏ chưa có sản phẩm đã công bố.')).toBeVisible();
    const id = orders.find((o) => o.total === 320000)!.id;
    await login(a.id, 'Seller:shop:' + stores[0].id);
    await page.goto('/don-ban');
    const form = page.getByRole('form', { name: 'Đơn ' + id });
    const click = (name: string) => form.getByRole('button', { name, exact: true }).click();
    await expect(form).toContainText('Hạn xác nhận');
    await click('Xác nhận đơn');
    await expect(form).toContainText('Hạn bàn giao');
    await click('Tạo mã vận đơn');
    await expect(form).toContainText('Vận đơn MV');
    await click('Xác nhận đã bàn giao');
    await expect(form).toContainText('Lô thực xuất');
    await form.getByLabel(/Đã giao lũy kế · Cà phê/).fill('1');
    await form.getByLabel(/Đã giao lũy kế · Mật ong/).fill('0');
    await expect(form).toContainText('Bàn giao đúng hạn');
    await click('Giao thiếu');
    await expect(form).toContainText('Chờ giao lại');
    await click('Xác nhận giao đủ mẫu');
    await form.getByLabel('Tiền thực thu').fill('320000');
    await click('Đối chiếu COD');
    await expect(form).toContainText('Đã đối chiếu COD');
    await page.screenshot({ path: info.outputPath('dispatch.png'), fullPage: true });
    await login(buyer.id, 'Customer:self:' + buyer.id);
    await page.goto('/don-hang');
    await expect(page.getByText(/Giao đủ lần 2/)).toBeVisible();
    const rating = page.locator('form').filter({ hasText: 'Cà phê' }).filter({ hasText: 'Gửi đánh giá' });
    await rating.getByLabel('Điểm từ 1 đến 5').fill('5');
    await rating.getByLabel('Nhận xét công khai').fill('Đúng sản phẩm mẫu');
    await rating.getByText('Gửi đánh giá').click();
    await expect(page.getByText('Sửa một lần trong 7 ngày')).toBeVisible();
    await page.goto('/san-pham/' + items[1].product);
    await expect(page.getByText(/Đúng sản phẩm mẫu/)).toBeVisible();
    await page.goto('/don-hang');
    const beforeRepurchase = await rows();
    await db.update(products).set({ salesPaused: true }).where(eq(products.id, items[1].product));
    await page.getByText('Mua lại theo giá hiện tại').click();
    await expect(page.getByText(/Chưa thêm vào giỏ/)).toBeVisible();
    await expect(page).toHaveURL(/don-hang/);
    await db.update(products).set({ salesPaused: false }).where(eq(products.id, items[1].product));
    await page.reload();
    await page.getByText('Mua lại theo giá hiện tại').click();
    await expect(page).toHaveURL(/dat-hang/);
    await expect(page.getByText(/Cà phê/).first()).toBeVisible();
    expect(await rows()).toEqual(expect.arrayContaining(beforeRepurchase));
    expect(await rows()).toHaveLength(beforeRepurchase.length);
    const [admin] = await db
      .insert(users)
      .values({ email: crypto.randomUUID() + '@example.org', verified: true, platform: 'Admin' })
      .returning();
    await login(admin.id, 'Admin:platform:');
    await page.goto('/vi-pham');
    await page.getByRole('combobox', { name: 'Sản phẩm', exact: true }).selectOption(items[1].product);
    await page.getByLabel('Mức độ').selectOption('serious');
    await page.getByRole('combobox', { name: 'Biện pháp', exact: true }).selectOption('suspend');
    const formCase = page.locator('form').filter({ hasText: 'Ghi quyết định' });
    await formCase.getByLabel('Lý do hoặc giải trình').fill('Kiểm tra ' + id);
    await formCase.getByLabel('Mô tả bằng chứng').fill('Ảnh thử nghiệm');
    await formCase.getByLabel(/Ảnh riêng/).setInputFiles({
      name: 'demo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW9sAAAAASUVORK5CYII=',
        'base64',
      ),
    });
    await formCase.getByText('Ghi quyết định').click();
    const record = page.locator('article').filter({ hasText: 'Kiểm tra ' + id });
    await expect(record).toContainText('Chờ rà soát');
    const urlEvidence = (await record.getByText('Tải bằng chứng').getAttribute('href'))!;
    await login(b.id, 'Seller:shop:' + stores[1].id);
    expect((await page.request.get(urlEvidence)).status()).toBe(404);
    await login(a.id, 'Seller:shop:' + stores[0].id);
    await page.goto('/vi-pham');
    expect((await page.request.get(urlEvidence)).status()).toBe(200);
    await record.getByLabel('Lý do hoặc giải trình').fill('Đã bổ sung nguồn gốc');
    await record.getByText('Yêu cầu xem xét lại').click();
    await expect(record).toContainText('Đã bổ sung nguồn gốc');
    await login(admin.id, 'Admin:platform:');
    await page.goto('/vi-pham');
    const verdict = record.locator('form').filter({ hasText: 'Gỡ biện pháp' });
    await verdict.getByLabel('Lý do hoặc giải trình').fill('Đã kiểm chứng');
    await verdict.getByText('Gỡ biện pháp').click();
    await expect(record).toContainText('Gỡ biện pháp · Đã kiểm chứng');
    await login(a.id, 'Seller:shop:' + stores[0].id);
    await page.goto('/vi-pham');
    await expect(record).toContainText('Gỡ biện pháp · Đã kiểm chứng');
    await page.screenshot({ path: info.outputPath('appeal.png'), fullPage: true });
  } finally {
    await close();
  }
});
