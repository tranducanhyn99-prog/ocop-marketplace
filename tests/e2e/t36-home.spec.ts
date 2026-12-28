import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { connectDb } from '../../src/server/db';
import { editorialContent } from '../../src/server/schema';

test('trang chủ chỉ dẫn tới nội dung công bố và giỏ thật', async ({ page }, info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const { db, close } = connectDb(url);
  const title = `Bài công bố ${crypto.randomUUID()}`;
  const draft = { kind: 'article' as const, title, body: 'Nội dung giả lập', province: '', shop: '', products: [] };
  const [entry] = await db.insert(editorialContent).values({ draft, published: draft, publishedAt: new Date() }).returning();
  try {
    await page.goto('/');
    const link = page.getByRole('link', { name: title });
    await expect(link).toBeVisible();
    await link.click();
    await expect(page.getByRole('heading', { name: title })).toBeVisible();
    await page.goto('/');
    await page.getByRole('link', { name: 'Giỏ hàng', exact: true }).first().click();
    await expect(page).toHaveURL(/\/dat-hang/);
    await page.goto('/');
    await page.screenshot({ path: info.outputPath('t36-trang-chu.png'), fullPage: true });
    await db.update(editorialContent).set({ published: null, publishedAt: null }).where(eq(editorialContent.id, entry.id));
    await page.reload();
    await expect(page.getByRole('link', { name: title })).toHaveCount(0);
  } finally {
    await db.delete(editorialContent).where(eq(editorialContent.id, entry.id));
    await close();
  }
});
