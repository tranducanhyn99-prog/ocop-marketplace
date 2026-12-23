import { expect, test } from '@playwright/test';
import { Client } from 'pg';

test('giỏ dữ liệu demo tách hàng tươi và hàng thường', async ({page}, info) => {
  const client = new Client({connectionString:process.env.DATABASE_URL});
  await client.connect();
  let ids: string[];
  try {
    const result = await client.query("select product from catalog_sku where code = any($1::text[]) order by code", [['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG']]);
    ids = result.rows.map(row => row.product);
    expect(ids).toHaveLength(3);
  } finally { await client.end(); }
  await page.goto('/tai-khoan');
  await page.getByLabel('Email', {exact:true}).first().fill('demo-buyer@example.org');
  await page.getByLabel('Mật khẩu', {exact:true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await expect(page.getByText('demo-buyer@example.org')).toBeVisible();
  for (const id of ids) {
    await page.goto(`/san-pham/${id}`);
    await page.getByRole('button',{name:'Thêm vào giỏ đã công bố'}).click();
    await expect(page.getByRole('link',{name:/Đã thêm/})).toBeVisible();
  }
  await page.getByRole('link',{name:/Đã thêm/}).click();
  await page.getByRole('button',{name:'Xem đơn dự kiến'}).click();
  await expect(page.getByText(/Tổng 230.000 đ/)).toBeVisible();
  await expect(page.getByText(/Tổng 320.000 đ/)).toBeVisible();
  await page.screenshot({path:info.outputPath('demo-split.png'),fullPage:true});
});
