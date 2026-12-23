import { expect, test } from '@playwright/test';

test('dữ liệu mô phỏng xuất hiện trong tìm kiếm và tài khoản đăng nhập được', async ({page}, info) => {
  await page.goto('/tim-kiem?q=com');
  await expect(page.getByText('[MÔ PHỎNG] Cốm Hà Nội 1').first()).toBeVisible();
  await page.screenshot({path: info.outputPath('tim-kiem-demo.png'), fullPage: true});
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', {exact: true}).first().fill('demo-buyer@example.org');
  await page.getByLabel('Mật khẩu', {exact: true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await expect(page.getByText('demo-buyer@example.org')).toBeVisible();
  await page.screenshot({path: info.outputPath('tai-khoan-demo.png'), fullPage: true});
});
