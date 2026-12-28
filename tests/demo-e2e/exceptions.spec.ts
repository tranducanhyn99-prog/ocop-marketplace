import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { Client } from 'pg';

test('seed: tranh tồn và tuyến hàng tươi', async ({ browser, baseURL }, info) => {
  execFileSync('node', ['--import', 'tsx', 'scripts/demo-p0-reset.ts'], { env: process.env });
  const db = new Client({connectionString:process.env.DATABASE_URL});
  await db.connect();
  const contexts = await Promise.all([browser.newContext({baseURL}), browser.newContext({baseURL})]);
  try {
    const rows = await db.query(`select s.id, s.code from catalog_sku s where s.code like 'KICH-BAN-%'`);
    const sku = Object.fromEntries(rows.rows.map(row => [row.code,row.id]));
    const addresses = await db.query(`select u.email,a.id,a.province from customer_address a join mv_user u on u.id=a.owner where u.email in ('demo-buyer@example.org','demo-buyer-2@example.org')`);
    const address = (email:string, province:string) => addresses.rows.find(row => row.email === email && row.province === province).id;
    const emails = ['demo-buyer@example.org','demo-buyer-2@example.org'];
    for (const [i, context] of contexts.entries()) {
      const page = await context.newPage();
      await page.goto('/tai-khoan');
      await page.getByLabel('Email',{exact:true}).first().fill(emails[i]);
      await page.getByLabel('Mật khẩu',{exact:true}).fill('MienViet-demo-2026');
      await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
      await expect(page.getByText(emails[i])).toBeVisible();
    }
    const post = (i:number,data:object) => contexts[i].request.post('/api/checkout',{data});
    const inputs = emails.map(email => ({address:address(email,'46'),province:'46',service:'standard',lines:[{sku:sku['KICH-BAN-TRANH-TON'],quantity:4}]}));
    const previews = await Promise.all(inputs.map((input,i)=>post(i,{action:'preview',...input})));
    expect(previews.map(r=>r.status())).toEqual([200,200]);
    const quotes = await Promise.all(previews.map(r=>r.json()));
    const results = await Promise.all(inputs.map((input,i)=>post(i,{action:'confirm',...input,accepted:quotes[i].revision,key:crypto.randomUUID(),common:'vietqr'})));
    expect(results.map(r=>r.status()).sort()).toEqual([200,409]);
    const rejected = await results.find(r=>r.status()===409)!.json();
    expect(rejected).toMatchObject({preview:{blocked:[{available:1}]}});
    const far = {address:address(emails[0],'48'),province:'48',service:'standard',lines:['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG'].map(code=>({sku:sku[code],quantity:1}))};
    const response = await post(0,{action:'preview',...far});
    expect(response.status()).toBe(200);
    const quote = await response.json();
    expect(quote.blocked).toEqual(expect.arrayContaining([expect.objectContaining({sku:sku['KICH-BAN-DAU']})]));
    expect(quote.groups.reduce((sum:number,g:{total:number})=>sum+g.total,0)).toBe(320000);
    writeFileSync(info.outputPath('api-exceptions.json'), JSON.stringify({statuses:results.map(r=>r.status()),rejected,far:quote},null,2));
  } finally {
    await Promise.all(contexts.map(context=>context.close()));
    await db.end();
  }
});
