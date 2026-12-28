import { expect, test } from '@playwright/test';

test('the storefront reads its catalog and adds a product to the cart', async ({ page }, info) => {
  await page.goto('/nguyen-mau');
  await page.getByRole('button', { name: 'Thêm Dâu tây Đà Lạt', exact: true }).click();
  await page.getByRole('button', { name: 'Giỏ hàng, 1 sản phẩm', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Giỏ hàng', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Giảm Dâu tây Đà Lạt' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('phase-1-cart.png'), fullPage: true });
});

test('catalog outage is visible and retry restores the storefront', async ({ page }) => {
  await page.route('**/api/demo/products', (route) => route.fulfill({ status: 503 }));
  await page.goto('/nguyen-mau');
  await expect(page.getByRole('alert').filter({ hasText: 'Không tải được sản phẩm' })).toBeVisible();
  await page.unroute('**/api/demo/products');
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByRole('button', { name: 'Thêm Dâu tây Đà Lạt', exact: true })).toBeVisible();
});

test('the technical page and HTTP API read the PostgreSQL fixture', async ({ page, request }) => {
  const response = await request.get('/api/health/ready');
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual({ ready: true, message: 'Dữ liệu giả lập: PostgreSQL sẵn sàng.' });
  await page.goto('/technical');
  await expect(page.getByRole('status')).toHaveText(body.message);
});
