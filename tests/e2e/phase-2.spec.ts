import { randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, customerAddresses, events, invitations, phoneChecks, shops, users } from '../../src/server/schema';

function connection() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) {
    throw new Error('Phase 2 fixtures require the application and Playwright to share the dedicated test database.');
  }
  return connectDb(url);
}

test('active role scopes shop access and loses access after revocation', async ({ page, context, baseURL }, info) => {
  const { db, close } = connection();
  try {
    const member = await actor(context, baseURL!, db);
    const other = (await db.insert(users).values({ email: email(), verified: true }).returning())[0];
    async function shop(owner: string, name: string) {
      const [application] = await db.insert(applications).values({ owner, state: 'approved', profile: { name }, files: {} }).returning();
      return (await db.insert(shops).values({ owner, registration: randomUUID(), application: application.id }).returning())[0];
    }
    const own = await shop(member, 'Gian hàng riêng');
    const foreign = await shop(other.id, 'Gian hàng được giao');
    const [employee] = await db.insert(invitations).values({ shop: foreign.id, member, role: 'WarehouseStaff', status: 'active' }).returning();
    await page.goto('/khong-gian');
    const select = page.getByLabel('Vai trò và phạm vi');
    await select.selectOption(`Seller:shop:${own.id}`);
    await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await expect(page.getByText('Có quyền xem doanh thu', { exact: false })).toBeVisible();
    const endpoint = (id: string) => `/api/gian-hang/${id}/quyen`;
    expect((await context.request.get(endpoint(foreign.id))).status()).toBe(404);
    await select.selectOption(`WarehouseStaff:shop:${foreign.id}`);
    await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await expect(page.getByText('Gian hàng được giao · inventory:manage')).toBeVisible();
    const scoped = await context.request.get(endpoint(foreign.id));
    expect(scoped.status()).toBe(200);
    expect((await scoped.json()).actions).toEqual(['inventory:manage']);
    await page.screenshot({ path: info.outputPath('phase-2-scoped-role.png'), fullPage: true });
    expect((await context.request.get(endpoint(own.id))).status()).toBe(404);
    await db.update(invitations).set({ status: 'revoked' }).where(eq(invitations.id, employee.id));
    expect((await context.request.get(endpoint(foreign.id))).status()).toBe(404);
    await page.reload();
    await expect(page.getByText('Vai trò hiện tại: Customer')).toBeVisible();
    const audit = await db.select().from(events).where(eq(events.actor, member));
    expect(audit.map((row) => row.after)).toContain(`WarehouseStaff:shop:${foreign.id}`);
    expect(audit.every((row) => row.result === 'success' && row.reason === 'Chuyển vai trò')).toBe(true);
  } finally { await close(); }
});

test('customer manages default addresses, rejects foreign writes and verifies OTP once', async ({ page, context, baseURL }, info) => {
  const { db, close } = connection();
  try {
    const owner = await actor(context, baseURL!, db);
    const other = (await db.insert(users).values({ email: email(), verified: true }).returning())[0];
    const [foreign] = await db.insert(customerAddresses).values({ owner: other.id, address: 'Địa chỉ riêng người khác', category: 'Khác' }).returning();
    await page.goto('/dia-chi');
    for (const name of ['Địa chỉ A', 'Địa chỉ B']) {
      const form = page.getByRole('form', { name: 'Thêm địa chỉ' });
      await form.getByLabel('Địa chỉ').fill(name);
      await form.getByLabel('Tỉnh/thành').selectOption('46');
      await form.getByRole('button', { name: 'Thêm địa chỉ' }).click();
      await expect(page.getByRole('form', { name, exact: true })).toBeVisible();
    }
    const addressB = page.getByRole('form', { name: 'Địa chỉ B', exact: true });
    await addressB.getByRole('button', { name: 'Đặt mặc định' }).click();
    await expect(addressB.getByText('Địa chỉ mặc định')).toBeVisible();
    await expect(page.getByText(foreign.address)).toHaveCount(0);
    await addressB.locator('input[name=id]').evaluate((el, id) => { (el as HTMLInputElement).value = id; }, foreign.id);
    await addressB.getByRole('button', { name: 'Xóa địa chỉ' }).click();
    await expect(page.getByText('Không tìm thấy địa chỉ.')).toBeVisible();
    expect(await db.select().from(customerAddresses).where(eq(customerAddresses.id, foreign.id))).toHaveLength(1);
    await page.goto('/dia-chi');
    await addressB.getByLabel('Địa chỉ').fill('Địa chỉ B mới');
    await addressB.getByRole('button', { name: 'Lưu địa chỉ' }).click();
    const updated = page.getByRole('form', { name: 'Địa chỉ B mới', exact: true });
    await updated.getByRole('button', { name: 'Xóa địa chỉ' }).click();
    await expect(page.getByRole('form', { name: 'Địa chỉ A', exact: true }).getByText('Địa chỉ mặc định')).toBeVisible();

    async function requestCode(phone: string) {
      await page.goto('/dia-chi');
      await page.getByLabel('Số điện thoại').fill(phone);
      await page.getByRole('button', { name: 'Tạo mã mô phỏng' }).click();
      const message = page.getByText(/Mã OTP mô phỏng: \d{6}/);
      await expect(message).toBeVisible();
      return (await message.innerText()).slice(-6);
    }
    async function verify(code: string) {
      await page.getByLabel('Mã OTP').fill(code);
      await page.getByRole('button', { name: 'Xác minh mã' }).click();
    }
    const code = await requestCode('0912345678');
    await verify(code);
    await expect(page.getByText('0912345678 · Đã xác minh')).toBeVisible();
    await page.screenshot({ path: info.outputPath('phase-2-verified-contact.png'), fullPage: true });
    await verify(code);
    await expect(page.getByText('Mã sai, hết hạn hoặc đã dùng.')).toBeVisible();
    const expired = await requestCode('0912345679');
    await expect(page.getByText('0912345679 · Chưa xác minh')).toBeVisible();
    await db.update(phoneChecks).set({ expires: new Date(0) }).where(eq(phoneChecks.owner, owner));
    await verify(expired);
    await expect(page.getByText('Mã sai, hết hạn hoặc đã dùng.')).toBeVisible();
    const fresh = await requestCode('0912345679');
    await verify(fresh === '111111' ? '222222' : '111111');
    await expect(page.getByText('Mã sai, hết hạn hoặc đã dùng.')).toBeVisible();
  } finally { await close(); }
});

const email = () => `${randomUUID()}@example.org`;
async function actor(context: BrowserContext, url: string, db: ReturnType<typeof connectDb>['db']) {
  const [user] = await db.insert(users).values({ email: email(), verified: true }).returning();
  await context.addCookies([{ name: 'mv-session', value: await issue(db, user.id, 'session'), url, httpOnly: true }]);
  return user.id;
}
