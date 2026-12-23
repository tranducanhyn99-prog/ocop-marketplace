import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';

test('giỏ dữ liệu demo tách hàng tươi và hàng thường', async ({page}, info) => {
  test.setTimeout(60000);
  execFileSync('node', ['--import','tsx','scripts/demo-p0-reset.ts'], {env:process.env});
  const client = new Client({connectionString:process.env.DATABASE_URL});
  await client.connect();
  let ids: string[];
  let shop: string;
  try {
    const result = await client.query("select product from catalog_sku where code = any($1::text[]) order by code", [['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG']]);
    ids = result.rows.map(row => row.product);
    expect(ids).toHaveLength(3);
    shop = (await client.query("select shop from catalog_sku where code='KICH-BAN-DAU'")).rows[0].shop;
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
  await page.getByLabel('Trả chung').selectOption('vietqr');
  await page.getByRole('button',{name:'Xác nhận đặt hàng'}).click();
  await expect(page.getByRole('heading',{name:'Đơn của tôi'})).toBeVisible();
  await page.getByLabel('Số tiền mẫu').fill('550000');
  await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
  await expect(page.getByText(/Đã thu 230.000 đ/).first()).toBeVisible();
  await expect(page.getByText(/Đã thu 320.000 đ/).first()).toBeVisible();
  await page.screenshot({path:info.outputPath('demo-payment.png'),fullPage:true});
  const sellerContext = await page.context().browser()!.newContext({baseURL:info.project.use.baseURL as string});
  try {
    const seller = await sellerContext.newPage();
    await seller.goto('/tai-khoan');
    await seller.getByLabel('Email',{exact:true}).first().fill('demo-chuthe-1@example.org');
    await seller.getByLabel('Mật khẩu',{exact:true}).fill('MienViet-demo-2026');
    await seller.getByRole('button',{name:'Đăng nhập',exact:true}).click();
    await expect(seller.getByText('demo-chuthe-1@example.org')).toBeVisible();
    await seller.goto('/khong-gian');
    await seller.getByLabel('Vai trò và phạm vi').selectOption(`Seller:shop:${shop}`);
    await seller.getByRole('button',{name:'Chuyển vai trò'}).click();
    await expect(seller.locator('main strong').filter({hasText:'Seller'})).toBeVisible();
    await seller.goto('/don-ban');
    const order = seller.getByRole('form').filter({hasText:'230.000 đ'});
    await order.getByRole('button',{name:'Xác nhận đơn',exact:true}).click();
    await order.getByRole('button',{name:'Tạo mã vận đơn'}).click();
    await expect(order.getByText(/Vận đơn MV-/)).toBeVisible();
    const fresh = page.getByRole('article').filter({hasText:'Dâu tây'}).filter({hasText:'Đã thu 230.000 đ'});
    await fresh.getByRole('button',{name:'Hủy riêng đơn này'}).click();
    await expect(fresh.getByText(/Hoàn tiền: 230.000 đ/)).toBeVisible();
    await expect(page.getByText(/Đã thu 320.000 đ/).first()).toBeVisible();
    await page.screenshot({path:info.outputPath('demo-cancellation.png'),fullPage:true});
  } finally { await sellerContext.close(); }
});
