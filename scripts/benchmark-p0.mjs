import { chromium } from '@playwright/test';

// Local, simulated data only. This is a baseline, not a load test.
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
const base = `http://127.0.0.1:${process.env.MV_P0_APP_PORT || '35444'}`;
async function login(page, email) {
  await page.goto(`${base}/tai-khoan`);
  await page.getByLabel('Email', {exact: true}).first().fill(email);
  await page.getByLabel('Mật khẩu', {exact: true}).fill('MienViet-demo-2026');
  await page.getByRole('button', {name:'Đăng nhập', exact:true}).click();
  await page.getByText(email).waitFor();
}
async function measure(page, name, path, expected) {
  await page.goto(base + path);
  await page.getByText(expected).first().waitFor();
  const samples = [];
  for (let i=0;i<10;i++) {
    const start = performance.now();
    const response = await page.goto(base + path, {waitUntil:'load'});
    if (response?.status() !== 200) throw new Error(`${name}: HTTP ${response?.status()}`);
    await page.getByText(expected).first().waitFor();
    samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  console.log(`${name}: p50=${samples[4].toFixed(1)} ms, p95=${samples[9].toFixed(1)} ms (10 lần, đã làm nóng)`);
}
try {
  const buyer = await browser.newPage();
  await login(buyer, 'demo-buyer@example.org');
  await measure(buyer, 'Tìm kiếm', '/tim-kiem?q=com', '[MÔ PHỎNG] Cốm Hà Nội 1');
  await measure(buyer, 'Giỏ rỗng', '/dat-hang', 'Đặt hàng');
  const { Client } = await import('pg');
  const client = new Client({connectionString: process.env.DATABASE_URL});
  await client.connect();
  const ids = (await client.query("select product from catalog_sku where code = any($1::text[]) order by code", [['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG']])).rows.map(row => row.product);
  await client.end();
  if (ids.length !== 3) throw new Error('Thiếu dữ liệu giỏ T63.');
  for (const id of ids) {
    await buyer.goto(`${base}/san-pham/${id}`);
    await buyer.getByRole('button', {name:'Thêm vào giỏ đã công bố'}).click();
    await buyer.getByRole('link', {name:/Đã thêm/}).waitFor();
  }
  await measure(buyer, 'Giỏ 3 sản phẩm', '/dat-hang', 'Đặt hàng');
  const finance = await browser.newPage();
  await login(finance, 'demo-finance@example.org');
  await finance.goto(base+'/khong-gian');
  const option = await finance.locator('select[name=grant] option').evaluateAll(options => options.find(o=>o.value.startsWith('FinanceStaff:'))?.value);
  if (!option) throw new Error('Thiếu vai trò tài chính.');
  await finance.selectOption('select[name=grant]', option);
  await finance.getByRole('button', {name:'Chuyển vai trò'}).click();
  await finance.locator('strong').filter({hasText:'FinanceStaff'}).waitFor();
  await measure(finance, 'Báo cáo doanh thu', '/bao-cao?kind=revenue&from=2026-01-01&to=2026-01-31', 'Báo cáo Phase 9');
} finally { await browser.close(); }
