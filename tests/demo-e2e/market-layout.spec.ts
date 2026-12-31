import { expect, test } from '@playwright/test';

test('đọc và điều hướng các trang công khai trên cùng một hệ thống giao diện', async ({page}) => {
  for (const route of ['/', '/tim-kiem', '/bo-suu-tap', '/tai-khoan', '/lien-he', '/technical']) {
    await page.goto(route);
    await expect(page.locator('main h1').first()).toBeVisible();
    await expect(page.locator('body')).toHaveCSS('font-family', /Be Vietnam Pro/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (route !== '/') await expect(page.getByRole('link', {name:'Trang chủ Miền Việt'})).toHaveAttribute('href','/');
  }
});

test('các chức năng nằm dưới bộ chọn vai trò và dùng hết chiều rộng nội dung', async ({page}) => {
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', {exact:true}).first().fill('demo-chuthe-1@example.org');
  await page.getByLabel('Mật khẩu', {exact:true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await expect(page.getByText('demo-chuthe-1@example.org')).toBeVisible();
  await page.goto('/khong-gian');
  const menu = page.getByRole('navigation', {name:'Chức năng theo vai trò'});
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  const selector = await page.locator('form:has(select[name=grant])').boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(selector!.y + selector!.height);
  const contentWidth = await page.locator('main').evaluate(main => {
    const style = getComputedStyle(main);
    return main.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  });
  expect(box!.width).toBeGreaterThanOrEqual(contentWidth - 1);
});
