import { expect, test } from '@playwright/test';
import { Client } from 'pg';

test('chủ gian hàng chỉ xem quyền của gian hàng mình', async ({ page }) => {
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  let shops: { id: string; email: string }[];
  try {
    shops = (await db.query(`select s.id, u.email from mv_shop s join mv_user u on u.id=s.owner where u.email in ('demo-chuthe-1@example.org','demo-chuthe-2@example.org') order by u.email`)).rows;
  } finally { await db.end(); }
  expect(shops).toHaveLength(2);
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', { exact: true }).first().fill(shops[0].email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill('MienViet-demo-2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText(shops[0].email)).toBeVisible();
  await page.goto('/khong-gian');
  await page.getByLabel('Vai trò và phạm vi').selectOption(`Seller:shop:${shops[0].id}`);
  await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
  await expect(page.locator('main strong').filter({ hasText: 'Seller' })).toBeVisible();
  const own = await page.request.get(`/api/gian-hang/${shops[0].id}/quyen`);
  expect(own.status()).toBe(200);
  expect((await own.json()).actions).toContain('shop:manage');
  expect((await page.request.get(`/api/gian-hang/${shops[1].id}/quyen`)).status()).toBe(404);
});
