import { expect, test as base, type Page } from '@playwright/test';
import { reviewOcopOrders } from '../../src/server/after-sales';
import { reservedStatuses } from '../../src/server/lot-planning';
import { and, inArray, eq } from 'drizzle-orm';
import { scanQr, account, catalogFor, customer, session, testPool } from './p0-flow';
import {
  orderCases,
  shippedLots,
  invitations,
  productCertificates,
  refunds,
  customerAddresses,
  deliveryRoutes,
  applications,
  shops,
  inventoryLots,
  checkoutOrders,
  checkoutHolds,
} from '../../src/server/schema';
type DB = ReturnType<typeof testPool>['db'];

async function seed(db: DB, url: string) {
  const seller = await account(db);
  const [app] = await db
    .insert(applications)
    .values({
      owner: seller.id,
      state: 'approved',
      profile: { kind: 'HTX', province: '46', name: 'HTX thử' },
      files: {},
    })
    .returning();
  const [shop] = await db
    .insert(shops)
    .values({ owner: seller.id, application: app.id, registration: crypto.randomUUID(), activatedAt: new Date() })
    .returning();
  const items = await catalogFor(db, shop.id, seller.id);
  const lots = await db
    .insert(inventoryLots)
    .values(items.map(({ sku }) => ({ sku: sku.id, code: 'LO-' + sku.code, quantity: 5 })))
    .returning();
  const login = (page: Page, user: string, role?: string) => session(db, page, url, user, role);
  const orders = () => db.select().from(checkoutOrders).where(eq(checkoutOrders.shop, shop.id));
  const holds = () =>
    db
      .select({ quantity: checkoutHolds.quantity })
      .from(checkoutHolds)
      .innerJoin(checkoutOrders, eq(checkoutOrders.id, checkoutHolds.order))
      .where(and(eq(checkoutHolds.lot, lots[0].id), inArray(checkoutOrders.status, reservedStatuses)));
  async function cart(page: Page, firstOnly = false, quantity = 1) {
    const buyer = await customer(db);
    await login(page, buyer.id);
    for (const { product } of firstOnly ? items.slice(0, 1) : items) {
      await page.goto('/san-pham/' + product.id);
      await page.getByRole('button', { name: 'Thêm vào giỏ đã công bố' }).click();
      await expect(page.getByRole('link', { name: /Đã thêm/ })).toBeVisible();
    }
    await page.getByRole('link', { name: /Đã thêm/ }).click();
    await expect(page.getByLabel('Địa chỉ đã lưu')).toContainText('Huế');
    if (quantity > 1) {
      await expect(page.getByText(/Còn .*Tạm tính/)).toBeVisible();
      const field = page.getByRole('spinbutton');
      for (let i = 1; i < quantity; i++) await field.press('ArrowUp');
      await expect(field).toHaveValue(String(quantity));
    }
    return buyer;
  }
  return { db, shop, seller, items, lots, login, orders, holds, cart };
}
const test = base.extend<{ scenario: Awaited<ReturnType<typeof seed>> }>({
  scenario: async ({ baseURL }, runScenario) => {
    const { db, close } = testPool();
    try {
      await runScenario(await seed(db, baseURL!));
    } finally {
      await close();
    }
  },
});
const quote = async (page: Page, total: string) => {
  await page.getByRole('button', { name: 'Xem đơn dự kiến' }).click();
  await expect(page.getByText('Tổng cần trả ' + total + ' đ')).toBeVisible();
};
const submit = (page: Page) => page.getByRole('button', { name: 'Xác nhận đặt hàng' });

test('T66-01 · hai khách tranh mua 4 trong 5 hộp', async ({ page, browser, scenario: s }, info) => {
  const second = await browser.newPage({ viewport: page.viewportSize() });
  try {
    const pages = [page, second];
    await Promise.all(
      pages.map(async (p) => {
        await s.cart(p, true, 4);
        await quote(p, '920.000');
      }),
    );
    const statuses = await Promise.all(
      pages.map(async (p) => {
        const result = p.waitForResponse(
          (r) => r.url().endsWith('/api/checkout') && r.request().method() === 'POST',
        );
        await submit(p).click();
        return (await result).status();
      }),
    );
    expect([...statuses].sort()).toEqual([200, 409]);
    const failed = pages[statuses.indexOf(409)];
    await expect(pages[statuses.indexOf(200)].getByText(/COD cần thu · 920.000/)).toBeVisible();
    await expect(failed.getByText(/Tồn đủ điều kiện: 1/)).toBeVisible();
    const field = failed.getByRole('spinbutton');
    for (let i = 4; i > 1; i--) await field.press('ArrowDown');
    await expect(field).toHaveValue('1');
    await quote(failed, '230.000');
    expect(await s.orders()).toMatchObject([{ total: 920000, captured: 0 }]);
    expect(await s.holds()).toMatchObject([{ quantity: 4 }]);
    await failed.screenshot({ path: info.outputPath('remaining.png'), fullPage: true });
  } finally {
    await second.close();
  }
});

test('T66-02 · tuyến 36 giờ giữ dâu trong giỏ', async ({ page, scenario: s }, info) => {
  const buyer = await s.cart(page);
  await quote(page, '550.000');
  await s.db
    .insert(deliveryRoutes)
    .values({ shop: s.shop.id, province: '01', service: 'standard', hours: 36, baseFee: 0, feePerKg: 0 });
  const [far] = await s.db
    .insert(customerAddresses)
    .values({ owner: buyer.id, category: 'Nhà riêng', address: 'Xa mô phỏng', province: '01' })
    .returning();
  await page.reload();
  await page.getByLabel('Địa chỉ đã lưu').selectOption(far.id);
  await quote(page, '320.000');
  await expect(page.getByText(/Dâu.*Vẫn giữ trong giỏ/)).toBeVisible();
  await page.screenshot({ path: info.outputPath('outside.png'), fullPage: true });
  await submit(page).click();
  await expect(page.getByRole('heading', { name: 'Đơn của tôi' })).toBeVisible();
  await page.goto('/dat-hang');
  await expect(page.getByRole('spinbutton')).toHaveCount(1);
  await expect(page.getByRole('spinbutton', { name: /Dâu/ })).toHaveValue('1');
  await page.getByLabel('Địa chỉ đã lưu').selectOption(far.id);
  await page.getByText('Xem đơn dự kiến').click();
  await expect(page.getByText(/Vẫn giữ trong giỏ/)).toBeVisible();
  await expect(submit(page)).toBeDisabled();
  expect(await s.orders()).toMatchObject([{ total: 320000 }]);
  expect(await s.holds()).toHaveLength(0);
});
type Scenario = Awaited<ReturnType<typeof seed>>;
const orderCard = (page: Page, id: string) => page.locator('article').filter({ hasText: id });
async function paidPair(page: Page, s: Scenario) {
  const buyer = await s.cart(page);
  await quote(page, '550.000');
  await page.getByLabel('Trả chung').selectOption('vietqr');
  await submit(page).click();
  await page.getByLabel('Số tiền mẫu').fill('550000');
  await page.getByText('Gửi kết quả thanh toán mẫu').click();
  await expect(page.getByText(/Đã thu 230.000 đ/)).toBeVisible();
  await expect(page.getByText(/Đã thu 320.000 đ/)).toBeVisible();
  const orders = await s.orders();
  const fresh = orders.find((o) => o.total === 230000)!,
    regular = orders.find((o) => o.total === 320000)!;
  expect(fresh.payment).toBeTruthy();
  expect(regular.payment).toBe(fresh.payment);
  await s.login(page, s.seller.id, 'Seller:shop:' + s.shop.id);
  await page.goto('/don-ban');
  const form = page.getByRole('form').filter({ hasText: fresh.id });
  await form.getByText('Xác nhận đơn', { exact: true }).click();
  await form.getByText('Tạo mã vận đơn').click();
  await expect(form).toContainText('Vận đơn MV-');
  return { buyer, fresh, regular, form };
}

test('T66-03 · OCOP chờ, nhắc, chuyển CSKH rồi hủy duy nhất một lần', async ({ page, scenario: s }, info) => {
  test.setTimeout(90000);
  // The OCOP worker scans all orders, so only one browser project should advance the clock at a time.
  const client = await s.db.$client.connect();
  try {
    await expect
      .poll(async () => (await client.query('select pg_try_advisory_lock(646603) as locked')).rows[0].locked, {
        timeout: 60000,
      })
      .toBe(true);
    const hour = 3600000,
      t = Date.now();
    const product = s.items[0].product.id;
    await s.db.insert(productCertificates).values({
      product,
      certificate: 'OCOP-' + product,
      stars: 3,
      startsAt: new Date(t - hour),
      expiresAt: new Date(t + 100 * hour),
    });
    const { buyer, fresh, regular, form } = await paidPair(page, s);
    expect(fresh.snapshot.lines[0].ocop?.stars).toBe(3);
    const start = Date.now();
    await s.db
      .update(productCertificates)
      .set({ expiresAt: new Date(start) })
      .where(eq(productCertificates.product, product));
    const scan = (h: number, offset = 0) => reviewOcopOrders(s.db, new Date(start + h * hour + offset));
    await scan(0);
    await form.getByText('Xác nhận đã bàn giao').click();
    await expect(page.getByRole('status')).toContainText('OCOP');
    await s.login(page, buyer.id);
    await page.goto('/san-pham/' + product);
    await expect(page.getByText(/OCOP 3 sao/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Thêm vào giỏ đã công bố' })).toHaveCount(0);
    const card = orderCard(page, fresh.id);
    const see = async (h: number, offset: number, text: string) => {
      await scan(h, offset);
      await page.goto('/don-hang');
      await expect(card).toContainText(text);
      await expect(orderCard(page, regular.id)).toContainText('Đã thu 320.000 đ');
    };
    await see(12, -1, 'Đang chờ bạn xác nhận lại');
    await expect(card).toContainText('OCOP 3 sao khi đặt');
    await see(12, 0, 'Nhắc xác nhận lại');
    await page.screenshot({ path: info.outputPath('reminder.png'), fullPage: true });
    await see(24, -1, 'Nhắc xác nhận lại');
    await see(24, 0, 'CSKH cần hỗ trợ');
    const support = await account(s.db, 'SupportStaff');
    await s.login(page, support.id, 'SupportStaff:platform:');
    await page.goto('/hau-mai');
    const incident = page.getByRole('listitem').filter({ hasText: fresh.id });
    const history = incident.getByLabel('Lịch sử liên hệ CSKH').getByRole('listitem');
    await expect(incident).toContainText('CSKH cần liên hệ');
    await expect(history).toHaveCount(0);
    const result = 'Đã gọi thử, khách chưa trả lời';
    await incident.getByLabel('Kết quả liên hệ').fill(result);
    await incident.getByRole('button', { name: 'Ghi nhận liên hệ' }).click();
    await expect(history).toHaveCount(1);
    await expect(history).toContainText(result);
    await expect(history).toContainText(support.id);
    await incident.screenshot({ path: info.outputPath('support.png') });
    await s.login(page, buyer.id);
    await see(48, -1, 'CSKH cần hỗ trợ');
    expect(await s.holds()).toHaveLength(1);
    const stale = await page.context().newPage();
    await stale.goto('/don-hang');
    const retry = orderCard(stale, fresh.id).getByText('Tiếp tục nếu còn giao được');
    await expect(retry).toBeVisible();
    await see(48, 0, 'Hoàn tiền: 230.000 đ');
    await retry.click();
    await expect(stale.getByText('Đơn không đang chờ phản hồi OCOP.')).toBeVisible();
    await stale.close();
    await scan(48);
    await page.reload();
    await expect(card).toContainText('Đã hủy');
    await expect(card).not.toContainText('CSKH cần hỗ trợ');
    await expect(card.getByText('Tiếp tục nếu còn giao được')).toHaveCount(0);
    expect((await s.orders()).find((o) => o.id === fresh.id)).toMatchObject({
      status: 'cancelled',
      ocopStage: null,
      ocopSince: null,
    });
    expect(await s.holds()).toHaveLength(0);
    expect(await s.db.select().from(refunds).where(eq(refunds.order, fresh.id))).toMatchObject([
      { goods: 230000 },
    ]);
    expect((await s.orders()).find((o) => o.id === regular.id)).toEqual(regular);
    await page.screenshot({ path: info.outputPath('timeout.png'), fullPage: true });
    await s.login(page, support.id, 'SupportStaff:platform:');
    await page.goto('/hau-mai');
    await expect(history).toHaveCount(1);
    await expect(history).toContainText(result);
    await expect(incident.getByRole('button', { name: 'Ghi nhận liên hệ' })).toHaveCount(0);
    await expect(page.getByRole('listitem').filter({ hasText: regular.id })).toHaveCount(0);
  } finally {
    client.release(true);
  }
});

test('T66-04 · hủy sau tạo vận đơn chỉ hoàn phần dâu', async ({ page, scenario: s }, info) => {
  const { buyer, fresh, regular } = await paidPair(page, s);
  const control = page.getByRole('form').filter({ hasText: regular.id });
  await control.getByText('Xác nhận đơn', { exact: true }).click();
  await control.getByText('Xác nhận đã bàn giao').click();
  await expect(control).toContainText('Lô thực xuất');
  await s.login(page, buyer.id);
  await page.goto('/don-hang');
  const cancel = 'Hủy riêng đơn này';
  const stale = await page.context().newPage();
  await stale.goto('/don-hang');
  await expect(orderCard(stale, fresh.id).getByText(cancel)).toBeVisible();
  await expect(orderCard(page, regular.id).getByText(cancel)).toHaveCount(0);
  await orderCard(page, fresh.id).getByText(cancel).click();
  await expect(orderCard(page, fresh.id)).toContainText('Hoàn tiền: 230.000 đ');
  await orderCard(stale, fresh.id).getByText(cancel).click();
  await expect(orderCard(stale, fresh.id).getByText(cancel)).toHaveCount(0);
  await stale.close();
  await expect(orderCard(page, regular.id)).toContainText('Đã thu 320.000 đ');
  const finance = await account(s.db);
  await s.db
    .insert(invitations)
    .values({ shop: s.shop.id, member: finance.id, status: 'active', role: 'FinanceStaff' });
  await s.login(page, finance.id, 'FinanceStaff:shop:' + s.shop.id);
  await page.goto('/tra-soat');
  const row = page.getByRole('listitem').filter({ hasText: fresh.id });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Tiền hàng 230.000 đ');
  await row.getByText('Ghi nhận hoàn mô phỏng').click();
  await expect(row).toContainText('completed');
  await page.screenshot({ path: info.outputPath('refund.png'), fullPage: true });
  expect(await s.db.select().from(refunds).where(eq(refunds.order, fresh.id))).toMatchObject([
    { goods: 230000, shipping: 0, status: 'completed' },
  ]);
  expect(await s.db.select().from(refunds).where(eq(refunds.order, regular.id))).toHaveLength(0);
  const orders = await s.orders();
  expect(orders.find((o) => o.id === regular.id)).toMatchObject({ status: 'shipped', captured: 320000 });
  expect(orders.find((o) => o.id === fresh.id)).toMatchObject({ status: 'cancelled', shippedAt: null });
});

test('T66-05 · thu hồi đúng một hộp lô A, giữ nguyên lô B và đơn đối chứng', async ({
  page,
  scenario: s,
}, info) => {
  test.setTimeout(60000);
  const a = s.lots[0];
  await s.db
    .update(inventoryLots)
    .set({ quantity: 1, expiresAt: new Date(Date.now() + 10 * 86400000) })
    .where(eq(inventoryLots.id, a.id));
  const [b] = await s.db.insert(inventoryLots).values({ sku: a.sku, code: 'CONTROL-B', quantity: 5 }).returning();
  async function deliver(quantity: number) {
    const buyer = await s.cart(page, true, quantity);
    await quote(page, quantity === 2 ? '460.000' : '230.000');
    await submit(page).click();
    await expect(page.getByRole('heading', { name: 'Đơn của tôi' })).toBeVisible();
    const heading = page.getByRole('heading', { level: 3, name: /^Đơn / });
    const id = (await heading.innerText()).replace(/^Đơn /, '');
    await s.login(page, s.seller.id, 'Seller:shop:' + s.shop.id);
    await page.goto('/don-ban');
    const form = page.getByRole('form').filter({ hasText: id });
    for (const name of ['Xác nhận đơn', 'Xác nhận đã bàn giao', 'Xác nhận giao đủ mẫu'])
      await form.getByRole('button', { name, exact: true }).click();
    await expect(form.getByLabel('Tiền thực thu')).toBeVisible();
    return { buyer, id };
  }
  const first = await deliver(2),
    control = await deliver(1);
  const lines = (id: string) =>
    s.db
      .select({ lot: shippedLots.lot, quantity: shippedLots.quantity })
      .from(shippedLots)
      .where(eq(shippedLots.order, id));
  expect((await lines(first.id)).sort((x, y) => x.lot.localeCompare(y.lot))).toEqual(
    [a.id, b.id].sort().map((lot) => ({ lot, quantity: 1 })),
  );
  expect(await lines(control.id)).toEqual([{ lot: b.id, quantity: 1 }]);
  const original = (await s.orders()).find((o) => o.id === control.id);
  const staff = await account(s.db);
  await s.db
    .insert(invitations)
    .values({ shop: s.shop.id, member: staff.id, status: 'active', role: 'WarehouseStaff' });
  await s.login(page, staff.id, 'WarehouseStaff:shop:' + s.shop.id);
  await page.goto('/kho-hang?sku=' + a.sku);
  const lot = page.getByRole('form', { name: a.code, exact: true });
  await lot.getByLabel('Lý do').fill('Thu hồi thử lô A');
  await lot.getByText('Thu hồi theo lô').click();
  await expect(lot).toContainText('Đang cách ly');
  await s.login(page, first.buyer.id);
  await page.goto('/don-hang');
  await expect(orderCard(page, first.id)).toContainText('Thông báo thu hồi theo lô: 1 đơn vị');
  await s.login(page, control.buyer.id);
  await page.goto('/don-hang');
  await expect(orderCard(page, control.id)).toBeVisible();
  await expect(orderCard(page, control.id)).not.toContainText('Thông báo thu hồi');
  const support = await account(s.db, 'SupportStaff');
  await s.login(page, support.id, 'SupportStaff:platform:');
  await page.goto('/hau-mai');
  await expect(orderCard(page, first.id)).toContainText('1 đơn vị · Thu hồi thử lô A');
  await expect(orderCard(page, control.id)).toHaveCount(0);
  expect(await s.db.select().from(orderCases).where(eq(orderCases.order, first.id))).toMatchObject([
    { kind: 'recall', lot: a.id, sku: a.sku, quantity: 1 },
  ]);
  expect(await s.db.select().from(orderCases).where(eq(orderCases.order, control.id))).toHaveLength(0);
  expect((await s.orders()).find((o) => o.id === control.id)).toEqual(original);
  expect(await s.db.select().from(inventoryLots).where(eq(inventoryLots.id, b.id))).toMatchObject([
    { isolated: false, quantity: 3 },
  ]);
  await page.context().clearCookies();
  for (const target of [a, b]) {
    await page.goto('/truy-xuat/' + target.id);
    await expect(page.getByRole('heading', { name: 'Truy xuất lô ' + target.code })).toBeVisible();
    await expect(page.getByText(/Lô đang bị cách ly/)).toHaveCount(target === a ? 1 : 0);
    for (const hidden of [
      first.id,
      control.id,
      first.buyer.email,
      control.buyer.email,
      'Địa chỉ mô phỏng',
      'Tải bằng chứng riêng',
    ])
      await expect(page.locator('body')).not.toContainText(hidden);
    await page.screenshot({ path: info.outputPath(target === a ? 'recall.png' : 'control.png'), fullPage: true });
    await scanQr(page, target.id);
    await expect(page.getByText(/Lô đang bị cách ly/)).toHaveCount(target === a ? 1 : 0);
  }
});
