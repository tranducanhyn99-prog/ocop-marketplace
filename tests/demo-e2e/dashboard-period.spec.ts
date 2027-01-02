import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';

const january = 'range=custom&from=2026-01-01&to=2026-01-31';
const reset = () => { execFileSync(process.execPath, ['--import', 'tsx', 'scripts/demo-p0-reset.ts']); };
test.beforeAll(reset);
test.afterAll(reset);

async function login(page: Page, account: string, role: string) {
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', { exact: true }).first().fill(`demo-${account}@example.org`);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('MienViet-demo-2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText(`demo-${account}@example.org`)).toBeVisible();
  await page.goto('/khong-gian');
  const grant = await page.locator(`select[name=grant] option[value^="${role}:"]`).first().getAttribute('value');
  await page.selectOption('select[name=grant]', grant!);
  await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
  await expect(page.getByText(new RegExp('Vai trò hiện tại: ' + role))).toBeVisible();
}

test('dashboard compares a period with its predecessor and the same-period report', async ({ page }) => {
  await login(page, 'admin', 'Admin');
  await page.goto('/tong-quan?' + january);
  const revenue = page.getByRole('region', { name: 'Doanh thu theo kỳ' });
  const displayed = await revenue.getByRole('row', { name: /Tiền hàng thực bán/ }).getByRole('cell').first().innerText();
  await expect(revenue.getByRole('columnheader', { name: 'Kỳ trước' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Trạng thái đơn mới' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Sản phẩm bán chạy theo kỳ' })).toBeVisible();
  const stars = page.getByRole('region', { name: 'Phân bố hạng OCOP' });
  await expect(stars.getByRole('row', { name: /3 sao/ }).getByRole('cell').first()).toHaveText('15 sản phẩm');
  await page.getByRole('link', { name: 'Báo cáo cùng kỳ' }).click();
  await expect(page.getByRole('row', { name: /Tiền hàng thực bán/ })).toContainText(displayed.replace(/ đ$/, ''));
  await page.goto('/tong-quan?range=custom&from=2024-01-01&to=2024-01-02');
  await expect(page.getByRole('region', { name: 'Sản phẩm bán chạy theo kỳ' })).toContainText('Không có dữ liệu');
});

test('member charts respect financial and workspace permissions', async ({ page }) => {
  await login(page, 'chuthe-1', 'CooperativeManager');
  await page.goto('/tong-quan?' + january);
  await expect(page.getByRole('region', { name: 'Sản lượng theo thành viên HTX' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Doanh thu theo thành viên HTX' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Báo cáo thành viên cùng kỳ' }).click();
  await expect(page.getByRole('heading', { name: 'Sản lượng và doanh thu thành viên' })).toBeVisible();
  await page.goto('/khong-gian');
  const seller = await page.locator('select[name=grant] option[value^="Seller:"]').first().getAttribute('value');
  await page.selectOption('select[name=grant]', seller!);
  await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
  await expect(page.getByText(/Vai trò hiện tại: Seller/)).toBeVisible();
  await page.goto('/tong-quan?' + january);
  await expect(page.getByRole('region', { name: 'Doanh thu theo thành viên HTX' })).toBeVisible();
});
