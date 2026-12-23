import { expect, test } from '@playwright/test';

const roles = [
  ['demo-buyer@example.org', ['Customer']],
  ['demo-thanhvien-1@example.org', ['Producer']],
  ['demo-chuthe-1@example.org', ['Seller', 'CooperativeManager']],
  ['demo-warehouse@example.org', ['WarehouseStaff']],
  ['demo-order@example.org', ['OrderStaff']],
  ['demo-finance@example.org', ['FinanceStaff']],
  ['demo-moderator@example.org', ['Moderator']],
  ['demo-support@example.org', ['SupportStaff']],
  ['demo-admin@example.org', ['Admin']],
  ['demo-superadmin@example.org', ['SuperAdmin']],
] as const;

test('khách chưa đăng nhập xem được danh mục giả lập', async ({page}) => {
  await page.goto('/tim-kiem?q=com');
  await expect(page.getByText('[MÔ PHỎNG] Cốm Hà Nội 5').first()).toBeVisible();
});
for (const [email, grants] of roles) {
  test(`${email} chọn vai trò được cấp`, async ({page}) => {
    await page.goto('/tai-khoan');
    await page.getByLabel('Email', {exact:true}).first().fill(email);
    await page.getByLabel('Mật khẩu', {exact:true}).fill('MienViet-demo-2026');
    await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.goto('/khong-gian');
    for (const role of grants) {
      const option = await page.locator('select[name=grant] option').evaluateAll((options, name) => options.find(o => o.getAttribute('value')?.startsWith(`${name}:`))?.getAttribute('value'), role);
      expect(option).toBeTruthy();
      await page.selectOption('select[name=grant]', option!);
      await page.getByRole('button', {name:'Chuyển vai trò'}).click();
      await expect(page.locator('strong').filter({hasText:role})).toBeVisible();
    }
  });
}

test('khách và người mua không xem được báo cáo tài chính', async ({page}) => {
  await page.goto('/bao-cao?kind=revenue');
  await expect(page).toHaveURL(/\/tai-khoan/);
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', {exact:true}).first().fill('demo-buyer@example.org');
  await page.getByLabel('Mật khẩu', {exact:true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await expect(page.getByText('demo-buyer@example.org')).toBeVisible();
  await page.goto('/bao-cao?kind=revenue');
  await expect(page).toHaveURL(/\/khong-gian/);
  expect((await page.request.get('/api/bao-cao/revenue?format=xlsx')).status()).not.toBe(200);
});
