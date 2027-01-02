import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { dispatch, shipBy } from '../../src/server/dispatch';
import { applications, checkoutOrders, customerAddresses, deliveryRoutes, dispatchEvents, inventoryLots, phoneChecks, products, productSkus, shippedLots, shops, users } from '../../src/server/schema';

function database() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) throw Error('Dedicated test database required');
  return connectDb(url);
}

test('handover before, at and after its deadline through the Server Action', async ({ browser, baseURL }) => {
  const now = Number(process.env.T65_NOW);
  if (!Number.isFinite(now) || !now) throw Error('T65_NOW required');
  const { db, close } = database();
  const sellerContext = await browser.newContext(), buyerContext = await browser.newContext();
  try {
    const [seller, buyer] = await db.insert(users).values(Array.from({ length: 2 }, () => ({ email: `${crypto.randomUUID()}@example.org`, verified: true }))).returning();
    const [app] = await db.insert(applications).values({ owner: seller.id, state: 'approved', profile: {}, files: {} }).returning();
    const [shop] = await db.insert(shops).values({ owner: seller.id, application: app.id, registration: crypto.randomUUID() }).returning();
    const content = { name: 'Hàng mẫu', category: 'Nông sản' as const, tags: '', origin: 'Huế', storage: 'Khô', ingredients: 'Mẫu', process: 'Mẫu', season: 'Đang vào mùa' as const, photo: '' as const };
    const [product] = await db.insert(products).values({ shop: shop.id, producer: seller.id, draft: content, published: content }).returning();
    const [sku] = await db.insert(productSkus).values({ shop: shop.id, product: product.id, code: 'T65-BOUNDARY', price: 230000, grams: 500, package: 'Hộp' }).returning();
    await db.insert(inventoryLots).values({ sku: sku.id, code: 'T65-BOUNDARY', quantity: 3 });
    await db.insert(deliveryRoutes).values({ shop: shop.id, province: '46', service: 'standard', hours: 6, baseFee: 0, feePerKg: 0 });
    const [address] = await db.insert(customerAddresses).values({ owner: buyer.id, address: 'Mẫu', province: '46', category: 'Nhà riêng' }).returning();
    await db.insert(phoneChecks).values({ owner: buyer.id, phone: '0900000000', verifiedAt: new Date() });
    await buyerContext.addCookies([{ name: 'mv-session', value: await issue(db, buyer.id, 'session'), url: baseURL! }, { name: 'mv-active-role', value: 'Customer:global:', url: baseURL! }]);
    await sellerContext.addCookies([{ name: 'mv-session', value: await issue(db, seller.id, 'session'), url: baseURL! }, { name: 'mv-active-role', value: `Seller:shop:${shop.id}`, url: baseURL! }]);
    const input = { address: address.id, province: '46', service: 'standard', lines: [{ sku: sku.id, quantity: 1 }] };
    for (const delta of [-1, 0, 1]) {
      const preview = await (await buyerContext.request.post(`${baseURL}/api/checkout`, { data: { action: 'preview', ...input } })).json();
      expect((await buyerContext.request.post(`${baseURL}/api/checkout`, { data: { action: 'confirm', ...input, accepted: preview.revision, key: crypto.randomUUID(), methods: { [preview.groups[0].key]: 'cod' } } })).status()).toBe(200);
      const rows = await db.select().from(checkoutOrders).where(eq(checkoutOrders.shop, shop.id));
      const order = rows.find(row => !row.sellerConfirmedAt)!;
      await dispatch(db, shop.id, order.id, 'confirm', crypto.randomUUID(), new Date(now));
      const [confirmed] = await db.select().from(checkoutOrders).where(eq(checkoutOrders.id, order.id));
      const snapshot = { ...confirmed.snapshot, eta: new Date(now - delta + 3600000).toISOString(), deliveryHours: 1 };
      await db.update(checkoutOrders).set({ snapshot }).where(eq(checkoutOrders.id, order.id));
      expect(+shipBy({ ...confirmed, snapshot })!).toBe(now - delta);
      const page = await sellerContext.newPage();
      await page.goto(`${baseURL}/don-ban`);
      const form = page.getByRole('form', { name: `Đơn ${order.id}` });
      const response = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/don-ban');
      await form.getByRole('button', { name: 'Xác nhận đã bàn giao' }).click();
      expect((await response).ok()).toBeTruthy();
      await expect(page.getByRole('status')).toContainText('Đã cập nhật đơn');
      const [final] = await db.select().from(checkoutOrders).where(eq(checkoutOrders.id, order.id));
      expect(final.status).toBe('shipped');
      expect(await db.select().from(shippedLots).where(eq(shippedLots.order, order.id))).toHaveLength(1);
      const events = await db.select().from(dispatchEvents).where(eq(dispatchEvents.order, order.id));
      const ship = events.find(event => event.kind === 'ship');
      expect(ship?.at.getTime()).toBe(now);
      expect(ship?.message).toContain(delta > 0 ? 'Bàn giao trễ' : 'Bàn giao đúng hạn');
      await page.close();
    }
  } finally { await buyerContext.close(); await sellerContext.close(); await close(); }
});

test('Google callback creates a usable session over HTTP', async ({ browser, baseURL }) => {
  const { db, close } = database();
  const context = await browser.newContext();
  try {
    const start = await context.request.get(`${baseURL}/api/google?start=1`, { maxRedirects: 0 });
    expect(start.status()).toBe(307);
    const location = start.headers().location;
    expect(location).toBeTruthy();
    const authorization = new URL(location, baseURL);
    expect(authorization.origin).toBe('https://accounts.google.com');
    expect(authorization.searchParams.get('redirect_uri')).toBe(`${baseURL}/api/google`);
    const state = authorization.searchParams.get('state');
    expect(state).toBeTruthy();
    const callback = await context.request.get(`${baseURL}/api/google?code=t65-test-code&state=${state}`, { maxRedirects: 0 });
    expect(callback.status()).toBe(307);
    expect(callback.headers().location).toBe('/');
    const cookie = (await context.cookies()).find(c => c.name === 'mv-session');
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'Lax' });
    const page = await context.newPage();
    await page.goto(`${baseURL}/tai-khoan`);
    await expect(page.getByText('t65-google@example.org')).toBeVisible();
    const [user] = await db.select().from(users).where(eq(users.google, 't65-test-subject'));
    expect(user).toMatchObject({ email: 't65-google@example.org', verified: true });
    const replay = await context.request.get(`${baseURL}/api/google?code=t65-test-code&state=${state}`, { maxRedirects: 0 });
    expect(replay.headers().location).toContain('msg=');
    const next = '/dat-hang?mua-ngay=1';
    const query = new URLSearchParams({ start: '1', next });
    const resume = await context.request.get(`${baseURL}/api/google?${query}`, { maxRedirects: 0 });
    const resumeState = new URL(resume.headers().location).searchParams.get('state');
    const resumed = await context.request.get(`${baseURL}/api/google?code=t65-test-code&state=${resumeState}&next=/yeu-thich`, { maxRedirects: 0 });
    expect(resumed.headers().location).toBe(next);
  } finally { await context.close(); await close(); }
});
