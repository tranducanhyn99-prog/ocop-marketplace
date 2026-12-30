import jsQR from 'jsqr';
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
    const categories = await client.query('select name, rank from catalog_category where parent is null and state=\'active\' order by rank');
    expect(categories.rows).toEqual(['Nông sản','Thực phẩm chế biến','Đồ uống','Dược liệu và chăm sóc cá nhân','Thủ công','Quà tặng']
      .map((name,index)=>({name,rank:index+1})));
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
  const qr = page.getByRole('img',{name:'Mã QR thanh toán mô phỏng'});
  const src = (await qr.getAttribute('src'))!;
  const ref = await page.getByLabel('Mã giao dịch mẫu').inputValue();
  await qr.scrollIntoViewIfNeeded();
  await expect.poll(()=>qr.evaluate((img:HTMLImageElement)=>img.naturalWidth)).toBeGreaterThan(0);
  const pixels = await qr.evaluate(async (img: HTMLImageElement) => {
    await img.decode();
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=360;
    const ctx=canvas.getContext('2d')!;
    ctx.drawImage(img,0,0,360,360);
    const data=ctx.getImageData(0,0,360,360).data;
    let raw='';
    for (let i=0;i<data.length;i+=8192) raw+=String.fromCharCode(...data.subarray(i,i+8192));
    return btoa(raw);
  });
  const decoded = jsQR(new Uint8ClampedArray(Buffer.from(pixels,'base64')),360,360);
  expect(decoded?.data).toContain('QRIBFTTA530370454065500005802VN62290825'+ref+'6304');
  await qr.locator('..').screenshot({path:info.outputPath('vietqr.png')});
  await page.getByLabel('Mã giao dịch mẫu').fill('0'.repeat(25));
  await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
  await expect(page.getByRole('status')).toContainText('không khớp');
  await page.getByLabel('Mã giao dịch mẫu').fill(ref);
  await page.getByLabel('Số tiền mẫu').fill('550000');
  await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
  await expect(page.getByText(/Đã thu 230.000 đ/).first()).toBeVisible();
  await expect(page.getByText(/Đã thu 320.000 đ/).first()).toBeVisible();
  expect((await page.request.get(src)).status()).toBe(404);
  const fresh = page.getByRole('article').filter({hasText:'Dâu tây'}).filter({hasText:'Đã thu 230.000 đ'});
  await fresh.screenshot({path:info.outputPath('demo-payment.png')});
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
    await seller.goto('/san-pham-nhap');
    await expect(seller.locator('main > form select[name="category"] option')).toHaveCount(6);
    await seller.goto('/don-ban');
    const order = seller.getByRole('form').filter({hasText:'230.000 đ'});
    await order.getByRole('button',{name:'Xác nhận đơn',exact:true}).click();
    await order.getByRole('button',{name:'Tạo mã vận đơn'}).click();
    await expect(order.getByText(/Vận đơn MV-/)).toBeVisible();
    await fresh.getByRole('button',{name:'Hủy riêng đơn này'}).click();
    await expect(fresh.getByText(/Hoàn tiền: 230.000 đ/)).toBeVisible();
    await expect(page.getByText(/Đã thu 320.000 đ/).first()).toBeVisible();
    await fresh.screenshot({path:info.outputPath('demo-cancellation.png')});
  } finally { await sellerContext.close(); }
});
