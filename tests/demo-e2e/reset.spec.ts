import { expect, test } from '@playwright/test';

test('dữ liệu mô phỏng xuất hiện trong tìm kiếm và tài khoản đăng nhập được', async ({page}, info) => {
  await page.goto('/tim-kiem?q=com');
  await expect(page.getByText('Cốm Hà Nội lá sen').first()).toBeVisible();
  const result = page.getByRole('listitem').filter({hasText:'Cốm Hà Nội lá sen'}).first();
  await expect(result).toContainText('HTX Nông sản Vườn Sông Hồng');
  const photo = result.locator('img');
  await photo.scrollIntoViewIfNeeded();
  await photo.evaluate((img: HTMLImageElement) => img.decode());
  expect(await photo.evaluate((img: HTMLImageElement) => img.currentSrc))
    .toBe(new URL('/market/com.webp',page.url()).href);
  await expect(page.locator('main')).not.toContainText('[MÔ PHỎNG]');
  await page.screenshot({path: info.outputPath('tim-kiem-demo.png'), fullPage: true});
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', {exact: true}).first().fill('demo-buyer@example.org');
  await page.getByLabel('Mật khẩu', {exact: true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await expect(page).toHaveURL('/');
  await page.goto('/tai-khoan');
  await expect(page.getByText('demo-buyer@example.org')).toBeVisible();
  await page.screenshot({path: info.outputPath('tai-khoan-demo.png'), fullPage: true});
});
