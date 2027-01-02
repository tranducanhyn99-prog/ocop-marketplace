import { expect, test } from '@playwright/test';
import { execFileSync } from 'node:child_process';

const reset = () => execFileSync(process.execPath, ['--import', 'tsx', 'scripts/demo-p0-reset.ts']);
test.beforeAll(() => {
  reset();
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/demo-reports.ts']);
});
test.afterAll(() => { reset(); });

const groups = [
  ['admin', 'Admin', ['overview', 'orders', 'ocop', 'regions', 'trace', 'shipping', 'violations', 'audit']],
  ['finance', 'FinanceStaff', ['revenue', 'settlement', 'cooperative', 'members']],
  ['warehouse', 'WarehouseStaff', ['inventory']],
  ['support', 'SupportStaff', ['aftersales']],
] as const;

for (const [account, role, kinds] of groups) {
  test(`T68 · ${role} mở và tải báo cáo demo`, async ({ page }, info) => {
    test.setTimeout(90000);
    const email = `demo-${account}@example.org`;
    await page.goto('/tai-khoan');
    await page.getByLabel('Email', { exact: true }).first().fill(email);
    await page.getByLabel('Mật khẩu', { exact: true }).fill('MienViet-demo-2026');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByText(email)).toBeVisible();
    await page.goto('/khong-gian');
    const grant = await page.locator(`select[name=grant] option[value^="${role}:"]`).first().getAttribute('value');
    await page.selectOption('select[name=grant]', grant!);
    await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await expect(page.locator('strong').filter({ hasText: role })).toBeVisible();
    if (role === 'WarehouseStaff') {
      expect((await page.request.get('/api/bao-cao/revenue?format=csv')).status()).toBe(404);
    }
    for (const kind of kinds) {
      await test.step(kind, async () => {
        const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
        const period = ['trace', 'audit', 'aftersales', 'violations'].includes(kind) ? `from=${today}&to=${today}` : 'from=2026-01-01&to=2026-01-31';
        await page.goto(`/bao-cao?kind=${kind}&${period}`);
        await expect(page.locator('select[name=kind]')).toHaveValue(kind);
        const title = await page.locator('option:checked').first().innerText();
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
        const rows = await page.locator('tbody tr').count();
        expect(rows).toBeGreaterThan(0);
        if (kind === 'trace') await expect(page.locator('tbody')).toContainText('LO-THU-HOI-A');
        if (kind === 'settlement') await expect(page.locator('tbody')).toContainText('2026-01-26');
        if (kind === 'audit') await expect(page.locator('tbody')).toContainText('Cách ly lô A');
        for (const [label, format, signature] of [['Excel', 'xlsx', 'PK'], ['PDF', 'pdf', '%PDF-'], ['CSV', 'csv', '\ufeff']]) {
          const href = await page.getByRole('link', { name: 'Tải ' + label }).getAttribute('href');
          expect(href).toBe(`/api/bao-cao/${kind}?${period}&format=${format}`);
          const response = await page.request.get(href!);
          expect(response.status()).toBe(200);
          const body = await response.body();
          expect(body.subarray(0, Buffer.byteLength(signature)).toString()).toBe(signature);
          if (format === 'csv') {
            expect(response.headers()['content-type']).toBe('text/csv; charset=utf-8');
            expect(body.toString()).toContain('"' + title + '"');
            expect(body.toString().split('\r\n').length).toBeGreaterThanOrEqual(rows + 4);
          }
        }
        console.log(info.project.name, kind, rows);
        await page.screenshot({ path: info.outputPath(kind + '.png') });
      });
    }
  });
}
