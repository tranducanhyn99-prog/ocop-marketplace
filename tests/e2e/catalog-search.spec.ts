import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { connectDb } from '../../src/server/db';
import { applications, products, shops, users } from '../../src/server/schema';

test('empty product search suggests only categories from public listings', async ({ page }) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const { db, close } = connectDb(url);
  try {
    const [owner] = await db.insert(users).values({ email: `${randomUUID()}@example.org`, verified: true, producer: true }).returning();
    const [application] = await db.insert(applications).values({ owner: owner.id, state: 'approved', profile: { name: 'Gian hàng thử tìm kiếm', province: '01' }, files: {} }).returning();
    const [shop] = await db.insert(shops).values({ owner: owner.id, registration: randomUUID(), application: application.id }).returning();
    const keyword = `macca${randomUUID().slice(0, 8)}`;
    const draft = { name: `Hạt ${keyword}`, category: 'Nông sản', tags: '', origin: 'Hà Nội', storage: 'Khô', ingredients: 'Mắc ca', process: 'Sấy', season: 'Đang vào mùa', photo: '' } as const;
    const typo = `${keyword}x`;
    const privateDraft = { ...draft, name: `Bản nháp ${typo}`, category: 'Thực phẩm chế biến' } as const;
    await db.insert(products).values([
      { shop: shop.id, producer: owner.id, draft, published: draft, confirmed: true },
      { shop: shop.id, producer: owner.id, draft: privateDraft },
    ]);

    const query = new URLSearchParams({ q: typo, province: '01' });
    const response = await page.request.get(`/api/tim-kiem?${query}`);
    expect(response.ok()).toBe(true);
    const data = await response.json();
    expect(data).toMatchObject({ items: [], relatedCategories: ['Nông sản'] });
    expect(data.suggestions[0]).toMatchObject({ name: draft.name });
    expect(data.suggestions).not.toContainEqual(expect.objectContaining({ name: privateDraft.name }));
    query.set('category', privateDraft.category);
    const filtered = await page.request.get(`/api/tim-kiem?${query}`);
    expect(await filtered.json()).toMatchObject({ items: [], suggestions: [], relatedCategories: ['Nông sản'] });
    query.delete('category');
    await page.goto(`/tim-kiem?${query}`);
    await expect(page.getByRole('status')).toHaveText('Không tìm thấy kết quả.');
    await expect(page.getByRole('link', { name: draft.name })).toBeVisible();
    await expect(page.getByText(privateDraft.name, { exact: true })).toHaveCount(0);
    const categories = page.getByRole('region', { name: 'Danh mục liên quan' });
    await expect(categories.getByRole('link')).toHaveText(['Nông sản']);
    await categories.getByRole('link', { name: 'Nông sản' }).click();
    await expect(page.getByLabel('Từ khóa')).toHaveValue('');
    await expect(page.getByRole('combobox', { name: 'Danh mục', exact: true })).toHaveValue('Nông sản');
    await expect(page.getByRole('combobox', { name: 'Địa phương', exact: true })).toHaveValue('01');
    await expect(page.getByRole('link', { name: draft.name })).toBeVisible();
    await expect(categories).toHaveCount(0);
    const coffee = { ...draft, name: 'Cà phê Đắk Lắk ' + keyword, brand: 'Robusta ' + keyword };
    await db.insert(products).values({shop:shop.id, producer:owner.id, draft:coffee, published:coffee, confirmed:true});
    await page.goto('/tim-kiem');
    await page.getByLabel('Từ khóa').fill('ca phe dak lak ' + keyword);
    await expect(page.locator('datalist#matches option').first()).toHaveAttribute('value',coffee.name);
    const brand=await page.request.get('/api/tim-kiem?q=Robusta%20'+keyword);
    expect((await brand.json()).items[0].name).toBe(coffee.name);
  } finally { await close(); }
});
