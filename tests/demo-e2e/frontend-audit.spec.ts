import { expect, test, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { Client } from 'pg';

test.setTimeout(90000);
test.beforeAll(() => {
  execFileSync('node', ['--import','tsx','scripts/demo-p0-reset.ts'], {env:process.env});
});

async function login(page:Page, name:string) {
  await page.goto('/tai-khoan');
  await page.getByLabel('Email',{exact:true}).first().fill('demo-'+name+'@example.org');
  await page.getByLabel('Mật khẩu',{exact:true}).fill('MienViet-demo-2026');
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page.getByText('demo-'+name+'@example.org')).toBeVisible();
}
async function coffee(page:Page) {
  const db=new Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  try {
    const {rows}=await db.query("select product from catalog_sku where code='KICH-BAN-CA-PHE'");
    await page.goto('/san-pham/'+rows[0].product);
  } finally { await db.end(); }
}

test('cart stays with the customer across logout and tabs',async({page,context})=>{
  await login(page,'buyer');
  await coffee(page);
  await page.getByRole('button',{name:'Thêm vào giỏ đã công bố'}).click();
  await page.getByRole('link',{name:/Đã thêm/}).click();
  await expect(page.getByRole('spinbutton')).toHaveValue('1');
  const other=await context.newPage();
  await other.goto('/tai-khoan');
  await other.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  await expect(other.getByText('Đã đăng xuất.')).toBeVisible();
  await other.goto('/dat-hang');
  await expect(other.getByText(/Giỏ chưa có/)).toBeVisible();
  await expect(other.getByRole('spinbutton')).toHaveCount(0);
  await login(other,'buyer-2');
  await page.bringToFront();
  await expect(page.getByRole('spinbutton')).toHaveCount(0);
  await other.goto('/dat-hang');
  await expect(other.getByLabel('Địa chỉ đã lưu')).toBeVisible();
  await expect(other.getByRole('spinbutton')).toHaveCount(0);
  await other.goto('/tai-khoan');
  await other.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  await expect(other.getByText('Đã đăng xuất.')).toBeVisible();
  await login(other,'buyer');
  await other.goto('/dat-hang');
  await expect(other.getByRole('spinbutton')).toHaveValue('1');
});

test('buy now expires even when signing back in as the same customer',async({page})=>{
  await login(page,'buyer');
  await coffee(page);
  await page.getByRole('button',{name:'Mua ngay'}).click();
  await expect(page.getByText('Sản phẩm mua ngay')).toBeVisible();
  await expect(page.getByRole('spinbutton')).toHaveValue('1');
  await expect(page.getByRole('checkbox', { name: /^Chọn/ })).toHaveCount(0);
  await page.getByRole('spinbutton').fill('2');
  await expect(page.getByRole('spinbutton')).toHaveValue('2');
  await page.reload();
  await expect(page.getByRole('spinbutton')).toHaveValue('2');
  await page.goto('/tai-khoan');
  await page.getByRole('button',{name:'Đăng xuất',exact:true}).click();
  await expect(page.getByText('Đã đăng xuất.')).toBeVisible();
  await login(page,'buyer');
  await page.goto('/dat-hang?mua-ngay=1');
  await expect.poll(()=>page.evaluate(()=>sessionStorage.getItem('mv-buy-now'))).toBeNull();
  await expect(page.getByText(/Giỏ chưa có/)).toBeVisible();
});

test('seller can switch to Customer and return to the same product',async({page})=>{
  await login(page,'chuthe-1');
  await page.goto('/khong-gian');
  const select=page.getByRole('combobox').first();
  const seller=await select.locator('option').filter({hasText:'Seller'}).first().getAttribute('value');
  await select.selectOption(seller!);
  await page.getByRole('button',{name:'Chuyển vai trò'}).click();
  await expect(page.getByText(/Vai trò hiện tại: Seller/)).toBeVisible();
  await coffee(page);
  const path=new URL(page.url()).pathname;
  await expect(page.getByRole('button',{name:'Mua ngay'})).toHaveCount(0);
  await page.getByRole('button',{name:'Chuyển sang người mua'}).click();
  await expect(page.getByRole('button',{name:'Mua ngay'})).toBeVisible();
  expect(new URL(page.url()).pathname).toBe(path);
  await page.getByRole('button',{name:'Mua ngay'}).click();
  await expect(page.getByText('Sản phẩm mua ngay')).toBeVisible();
  await expect(page.getByRole('spinbutton')).toHaveValue('1');
});

test('home search and bottom navigation fit narrow screens',async({page})=>{
  await page.goto('/');
  for (const width of [320,360,390,414,1440]) {
    await page.setViewportSize({width,height:844});
    await page.getByLabel('Giao được đến').selectOption({label:'TP. Hồ Chí Minh'});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole('button',{name:'Tìm kiếm'})).toBeInViewport({ratio:1});
  }
});

test('seasonal collection distinguishes names by shop, pack and price',async({page})=>{
  await page.goto('/bo-suu-tap');
  const items=page.getByRole('article').first().getByRole('listitem');
  await expect(items.first()).toContainText(/đ/);
  const rows=await items.allTextContents();
  expect(rows.length).toBeGreaterThan(1);
  expect(new Set(rows).size).toBe(rows.length);
  expect(rows[0]).toMatch(/HTX|Cơ sở/);
  expect(rows[0]).toMatch(/\d+ g/);
});

test('browser receives a real favicon',async({request})=>{
  const icon=await request.get('/favicon.ico');
  expect(icon.status()).toBe(200);
  expect((await icon.body()).readUInt32LE(0)).toBe(65536);
});
