import { chromium } from '@playwright/test';

import { Client } from 'pg';
import { demoDatabaseUrl } from './demo-p0-guard.ts';
const connectionString = demoDatabaseUrl(process.env);
const runs = 30;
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
  const target = typeof expected === 'string' ? page.getByText(expected).first() : expected;
  await target.waitFor();
  const samples = [];
  for (let i=0;i<runs;i++) {
    const start = performance.now();
    const response = await page.goto(base + path, {waitUntil:'load'});
    if (response?.status() !== 200) throw new Error(`${name}: HTTP ${response?.status()}`);
    await target.waitFor();
    samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  const percentile = p => samples[Math.ceil(p * runs) - 1].toFixed(1);
  console.log(`${name}: p50=${percentile(.5)} ms, p95=${percentile(.95)} ms (${runs} lần, đã làm nóng)`);
}
try {
  const buyer = await browser.newPage();
  await login(buyer, 'demo-buyer@example.org');
  await measure(buyer, 'Tìm kiếm', '/tim-kiem?q=com', '[MÔ PHỎNG] Cốm Hà Nội 1');
  await measure(buyer, 'Giỏ rỗng', '/dat-hang', 'Giỏ chưa có sản phẩm đã công bố.');
  const client = new Client({connectionString});
  await client.connect();
  const ids = (await client.query("select product from catalog_sku where code = any($1::text[]) order by code", [['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG']])).rows.map(row => row.product);
  await client.end();
  if (ids.length !== 3) throw new Error('Thiếu dữ liệu giỏ T63.');
  for (const id of ids) {
    await buyer.goto(`${base}/san-pham/${id}`);
    await buyer.getByRole('button', {name:'Thêm vào giỏ đã công bố'}).click();
    await buyer.getByRole('link', {name:/Đã thêm/}).waitFor();
  }
  await measure(buyer, 'Giỏ 3 sản phẩm', '/dat-hang', buyer.getByText(/Tạm tính/).nth(2));
  const finance = await browser.newPage();
  await login(finance, 'demo-finance@example.org');
  await finance.goto(base+'/khong-gian');
  const option = await finance.locator('select[name=grant] option').evaluateAll(options => options.find(o=>o.value.startsWith('FinanceStaff:'))?.value);
  if (!option) throw new Error('Thiếu vai trò tài chính.');
  await finance.selectOption('select[name=grant]', option);
  await finance.getByRole('button', {name:'Chuyển vai trò'}).click();
  await finance.locator('strong').filter({hasText:'FinanceStaff'}).waitFor();
  await measure(finance, 'Báo cáo doanh thu', '/bao-cao?kind=revenue&from=2026-01-01&to=2026-01-31', finance.locator('tbody tr').first());
} finally { await browser.close(); }
