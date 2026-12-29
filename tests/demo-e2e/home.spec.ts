import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';

test('T68 · trang chủ T63 xếp theo đơn hoàn tất và chỉ hiện bài đã công bố', async ({ page, browser }, info) => {
  test.setTimeout(60000);
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/demo-p0-reset.ts']);
  const db = new Client({ connectionString: process.env.DATABASE_URL });
  await db.connect();
  try {
    // T63 sau reset chưa có hoàn tiền. Tính độc lập từ dòng đơn.
    const { rows } = await db.query(`
      select line->>'product' as id, sum((line->>'quantity')::int)::int as sold
      from checkout_order cross join lateral jsonb_array_elements(snapshot->'lines') line
      where status='completed' group by 1 order by sold desc, id limit 5`);
    expect(rows.map(row => row.sold)).toEqual([3, 3, 3, 3, 3]);
    await page.goto('/');
    const top = page.getByRole('article').filter({ hasText: 'Sản phẩm bán chạy' });
    expect(await top.locator('a').evaluateAll(links => links.map(link => link.getAttribute('href'))))
      .toEqual(rows.map(row => '/san-pham/' + row.id));
  } finally {
    await db.end();
  }
  const nav = page.getByRole('navigation', { name: 'Khám phá', exact: true });
  await expect(nav.locator('a')).toHaveCount(4);
  for (const [name, href] of [['Danh mục', '/tim-kiem'], ['OCOP', '/tim-kiem?stars=all'],
    ['Bộ sưu tập', '/bo-suu-tap'], ['Hợp tác xã', '/tim-kiem?group=cooperative']]) {
    const link = nav.getByRole('link', { name, exact: true });
    await expect(link).toHaveAttribute('href', href);
    await link.click();
    await expect(page).toHaveURL(href);
    await page.goto('/');
  }
  const title = '[MÔ PHỎNG] Mùa cốm T68';
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', { exact: true }).first().fill('demo-admin@example.org');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('MienViet-demo-2026');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText('demo-admin@example.org')).toBeVisible();
  await page.goto('/khong-gian');
  const grant = await page.locator('select[name=grant] option[value^="Admin:"]').first().getAttribute('value');
  await page.selectOption('select[name=grant]', grant!);
  await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
  await expect(page.locator('strong').filter({ hasText: 'Admin' })).toBeVisible();
  await page.goto('/quan-tri-noi-dung');
  await page.locator('section input[name=title]').fill(title);
  await page.locator('section textarea[name=body]').fill('Nội dung thử nghiệm trên bộ dữ liệu T63.');
  await page.getByRole('button', { name: 'Tạo bản nháp' }).click();
  const entry = page.getByRole('article').filter({ hasText: title });
  await entry.locator('button[value=approve]').click();
  await expect(entry.locator('button[value=publish]')).toBeVisible();
  const guest = await browser.newPage({ baseURL: info.project.use.baseURL, viewport: page.viewportSize() });
  try {
    const article = guest.getByRole('link', { name: title });
    await guest.goto('/');
    await expect(article).toHaveCount(0);
    await entry.locator('button[value=publish]').click();
    await expect(entry.locator('button[value=hide]')).toBeVisible();
    await guest.reload();
    await article.click();
    await expect(guest.getByRole('heading', { name: title })).toBeVisible();
    await entry.locator('button[value=hide]').click();
    await expect(entry.getByText(/Đang ẩn/)).toBeVisible();
    await guest.goto('/');
    await expect(article).toHaveCount(0);
  } finally {
    await guest.close();
  }
});
