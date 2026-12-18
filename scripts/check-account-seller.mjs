import { chromium } from '@playwright/test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import pg from 'pg';
import { parse } from 'dotenv';
const url = 'http://127.0.0.1:35818';
const connectionString = parse(fs.readFileSync('.env.test.local')).DATABASE_URL;
if (
  !connectionString ||
  !['localhost', '127.0.0.1'].includes(new URL(connectionString).hostname) ||
  !new URL(connectionString).pathname.includes('test')
)
  throw Error('Chỉ chạy với PostgreSQL test cục bộ.');
const db = new pg.Pool({ connectionString });
const output = 'test-results/phase-2-3';
fs.mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const email = () => crypto.randomUUID() + '@example.org';
    const address = email(),
      registration = crypto.randomUUID(),
      password = 'TestPassDemo123';
    const open = async (width = 390) => {
      const p = await browser.newPage({ viewport: { width, height: 850 } });
      p.setDefaultTimeout(5000);
      p.on('pageerror', (e) => console.error(e.message));
      return p;
    };
    const shot = async (p, name) => {
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await p.screenshot({ path: output + '/' + name + '.png', fullPage: true });
    };
    const click = async (p, text) => {
      await p.getByRole('button', { name: text, exact: true }).click();
    };
    const p = await open(320);
    await p.goto(url + '/tai-khoan?next=/ban-hang');
    await shot(p, 'email');
    const credentials = async (page) => {
      await page.locator('form:visible input[name=email]').first().fill(address);
      await page.locator('input[name=password]').first().fill(password);
    };
    await credentials(p);
    await click(p, 'Tạo tài khoản');
    await p.getByText(/Mở thư/).waitFor();
    const folder = '.mv-private/mail/';
    const mail = fs
      .readdirSync(folder)
      .map((f) => fs.readFileSync(folder + f, 'utf8'))
      .find((x) => x.startsWith(address + '\n'));
    await p.goto(url + mail.split('\n')[1]);
    await click(p, 'Xác minh email');
    await p.getByText(/Đã xác minh/).waitFor();
    await credentials(p);
    await click(p, 'Đăng nhập');
    await p.waitForURL(url + '/ban-hang');
    assert((await p.context().cookies()).find((c) => c.name === 'mv-session').httpOnly);
    console.log('email verified HttpOnly redirect OK');
    await shot(p, 'seller');
    for (const k of ['name', 'registration', 'bank', 'members', 'agent', 'place'])
      await p.locator('[name=' + k + ']').fill(k === 'registration' ? registration : 'Mẫu');
    await p.locator('[name=direct]').selectOption('yes');
    await p.locator('[name=photo]').setInputFiles(output + '/email.png');
    await p
      .locator('[name=origin]')
      .setInputFiles({ name: 'demo.txt', mimeType: 'text/plain', buffer: Buffer.from('demo') });
    await click(p, 'Gửi xét duyệt');
    await p.getByText('Chờ duyệt').waitFor();
    const doc = url + (await p.getByText('Tải bản đã lưu').first().getAttribute('href'));
    assert.equal((await fetch(doc)).status, 404);
    assert.equal((await p.request.get(doc)).status(), 200);
    console.log('seller direct file guest 404 owner 200');
    const actor = async (role) => {
      const e = email(),
        t = crypto.randomBytes(32).toString('hex');
      const {
        rows: [{ id }],
      } = await db.query(
        'insert into mv_user(email,verified,platform) values($1,true,$2) returning id',
        [e, role],
      );
      await db.query(
        "insert into mv_key(digest,\"userId\",kind,expires) values($1,$2,'session',now()+interval '5 minutes')",
        [crypto.createHash('sha256').update(t).digest('hex'), id],
      );
      const page = await open(1280);
      await page.context().addCookies([{ name: 'mv-session', value: t, url, httpOnly: true }]);
      return [page, e];
    };
    const [m] = await actor('Moderator');
    await m.goto(url + '/kiem-duyet');

    const article = m.locator('article').filter({ hasText: registration }).last();
    await article.screenshot({ path: output + '/review.png' });
    await article.locator('input[name=reason]').fill('Đạt');
    await click(article, 'Đã duyệt');
    await m.getByText('Đã ghi nhận quyết định.').waitFor();
    const [b, e] = await actor(null);
    await p.goto(url + '/nhan-vien');
    await shot(p, 'staff');
    await p.locator('[name=email]').fill(e);
    await click(p, 'Gửi lời mời');
    await p.getByText('Thu hồi').waitFor();
    await b.goto(url + '/nhan-vien');
    await click(b, 'Chấp nhận');
    await b.getByText(/Đang làm việc/).waitFor();
    await click(p, 'Thu hồi');
    await p.getByText(/Chưa có lời/).waitFor();
    await b.reload();
    await b.getByText(/Chưa có lời/).waitFor();
    console.log('review invite accept revoke OK');
    await p.goto(url + '/tai-khoan');
    await shot(p, 'password');
    const second = await open();
    await second.goto(url + '/tai-khoan');
    await credentials(second);
    await click(second, 'Đăng nhập');
    await second.getByText(address).waitFor();
    await click(p, 'Đăng xuất mọi thiết bị');
    await p.getByText(/Đã cập nhật/).waitFor();
    await second.reload();
    await second.getByText('Chào bạn').waitFor();
    await second.goto(url + '/api/google?start=1');
    await second.getByText(/chưa cấu hình/).waitFor();
    await shot(second, 'google');
    console.log('logout all and missing Google config OK');
  } finally {
    await browser.close();
    await db.end();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
