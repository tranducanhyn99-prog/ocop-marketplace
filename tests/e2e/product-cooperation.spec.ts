import { randomUUID } from 'node:crypto';
import { expect, test, type BrowserContext } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, cooperativeRecords, productionSites, productCertificates, productSkus, products, shops, users } from '../../src/server/schema';

test('HTX and Producer approve each product and agree before withdrawal', async ({ browser, context, page, baseURL }, info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const { db, close } = connectDb(url);
  const manager = await browser.newContext({ baseURL });
  const moderator = await browser.newContext({ baseURL });
  async function signIn(ctx: BrowserContext, producer: boolean) {
    const [user] = await db.insert(users).values({ email: `${randomUUID()}@example.org`, verified: true, producer }).returning();
    await ctx.addCookies([{ name: 'mv-session', value: await issue(db, user.id, 'session'), url: baseURL!, httpOnly: true }]);
    return user.id;
  }
  try {
    const producer = await signIn(context, true), owner = await signIn(manager, false);
    const [application] = await db.insert(applications).values({ owner, state: 'approved', profile: { name: 'HTX mẫu', kind: 'HTX', province: '46' }, files: {} }).returning();
    const [shop] = await db.insert(shops).values({ owner, registration: randomUUID(), application: application.id }).returning();
    await db.insert(productionSites).values({ producer, province: '46', address: 'Vườn mẫu ở Huế' });
    await db.insert(cooperativeRecords).values({ producer, cooperative: shop.id, kind: 'membership', status: 'active', sender: 'producer' });
    const draft = { name: `Cà phê ${randomUUID()}`, category: 'Đồ uống', tags: '', origin: 'Huế', storage: 'Khô', ingredients: 'Cà phê', process: 'Rang', season: 'Đang vào mùa', photo: '' } as const;
    await db.insert(products).values({ shop: shop.id, producer, draft, confirmed: true });
    const [privateApplication] = await db.insert(applications).values({ owner: producer, state: 'approved', profile: { name:'Gian hàng riêng mẫu', kind:'Hộ kinh doanh' }, files: {} }).returning();
    const [privateShop] = await db.insert(shops).values({ owner: producer, registration: randomUUID(), application: privateApplication.id }).returning();
    const ownDraft = { ...draft, name: draft.name + ' · Bao bì riêng' };
    const [ownProduct] = await db.insert(products).values({ shop: privateShop.id, producer, draft: ownDraft, confirmed:true, published: ownDraft }).returning();
    const [htxProduct] = await db.select().from(products).where(eq(products.shop, shop.id));
    await db.insert(productSkus).values([
      { shop: privateShop.id, product: ownProduct.id, code:'RIENG', price:100000, package:'Gói 500 g', grams:500 },
      { shop: shop.id, product: htxProduct.id, code:'HTX', price:50000, package:'Hộp 250 g', grams:250 },
    ]);
    const htx = await manager.newPage();
    await htx.goto('/khong-gian');
    await htx.getByLabel('Vai trò và phạm vi').selectOption(`CooperativeManager:cooperative:${shop.id}`);
    await htx.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await htx.getByRole('link', { name: 'Liên kết từng sản phẩm với HTX' }).click();
    const proposal = htx.getByRole('form', { name: `${draft.name} · HTX mẫu`, exact: true });
    await proposal.getByLabel('Tham chiếu bằng chứng nguồn gốc').fill('Hồ sơ lô mẫu 001');
    await proposal.getByRole('button', { name: 'Đề xuất liên kết' }).click();
    await expect(htx.getByText(/Chờ xác nhận/)).toBeVisible();
    await expect(htx.getByRole('button', { name: 'Chấp nhận', exact: true })).toHaveCount(0);
    await page.goto('/khong-gian');
    await page.getByLabel('Vai trò và phạm vi').selectOption(`Producer:self:${producer}`);
    await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await page.getByRole('link', { name: 'Liên kết từng sản phẩm với HTX' }).click();
    await page.getByRole('button', { name: 'Chấp nhận', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Cần kiểm duyệt nghi trùng');
    const [reviewer] = await db.insert(users).values({ email: `${randomUUID()}@example.org`, verified:true, platform:'Moderator' }).returning();
    await moderator.addCookies([{ name:'mv-session', value:await issue(db,reviewer.id,'session'), url:baseURL!, httpOnly:true }]);
    const review = await moderator.newPage();
    await review.goto('/khong-gian');
    await review.getByLabel('Vai trò và phạm vi').selectOption('Moderator:platform:');
    await review.getByRole('button', { name: 'Chuyển vai trò' }).click();
    await review.getByRole('link', { name: 'Duyệt sản phẩm' }).click();
    const pending = review.getByRole('article', { name: draft.name, exact:true });
    await pending.getByLabel('Lý do phân xử').fill('Cùng thành phần và quy trình, chỉ đổi bao bì');
    await pending.getByRole('button', { name: 'Xác nhận bán trùng' }).click();
    await expect(pending.getByText(/Đã xác nhận trùng/)).toBeVisible();
    await review.screenshot({ path: info.outputPath('phan-xu-ban-trung.png'), fullPage: true });
    await pending.getByRole('button', { name: 'Công bố sản phẩm' }).click();
    await expect(review.getByRole('main').getByRole('alert')).toContainText('Bản trùng vẫn đang bán');
    await page.getByRole('button', { name: 'Chấp nhận', exact: true }).click();
    await expect(page.getByRole('status')).toContainText('Dừng nhận đơn mới');
    async function switchRole(key:string) {
      await page.goto('/khong-gian');
      await page.getByLabel('Vai trò và phạm vi').selectOption(key);
      await page.getByRole('button', { name: 'Chuyển vai trò' }).click();
      await expect(page.getByText(`Vai trò hiện tại: ${key.split(':')[0]}`)).toBeVisible();
    }
    await switchRole(`Seller:shop:${privateShop.id}`);
    await page.goto('/san-pham-nhap');
    await page.getByRole('button', { name: 'Dừng nhận đơn mới' }).click();
    await expect(page.getByRole('button', { name: 'Mở bán lại' })).toBeVisible();
    await switchRole(`Producer:self:${producer}`);
    await page.goto('/lien-ket-san-pham');
    await page.getByRole('button', { name: 'Chấp nhận', exact: true }).click();
    await expect(page.getByText(/Có hiệu lực/)).toBeVisible();
    await review.goto('/duyet-san-pham');
    await pending.getByRole('button', { name: 'Công bố sản phẩm' }).click();
    const search = () => page.request.get(`/api/tim-kiem?group=product&q=${encodeURIComponent(draft.name)}`);
    await expect.poll(async () => (await (await search()).json()).items.map((item: { id: string }) => item.id)).toEqual([htxProduct.id]);
    await db.insert(productCertificates).values([
      { product: htxProduct.id, certificate: 'HTX-VERIFIED', stars: 4, startsAt: new Date(Date.now() - 86_400_000), expiresAt: new Date(Date.now() + 86_400_000) },
      { product: htxProduct.id, certificate: 'HTX-EXPIRED', stars: 5, startsAt: new Date(Date.now() - 172_800_000), expiresAt: new Date(Date.now() - 86_400_000) },
    ]);
    const guest = await browser.newContext({ baseURL });
    try {
      const publicPage = await guest.newPage();
      for (const route of ['htx', 'gian-hang']) {
        await publicPage.goto(`/${route}/${shop.id}`);
        const listing = publicPage.getByRole('article', { name: draft.name });
        await expect(listing.getByRole('link', { name: draft.name })).toHaveAttribute('href', `/san-pham/${htxProduct.id}?${new URLSearchParams({ back: `/${route}/${shop.id}` })}`);
        await expect(listing.getByText(/Hộp 250 g.*50\.000 đ/)).toBeVisible();
        await expect(listing.getByText(/OCOP 4 sao · hiệu lực đến/)).toBeVisible();
        await expect(listing.getByText(/OCOP 5 sao/)).toHaveCount(0);
        await expect(publicPage.getByRole('link', { name: ownDraft.name })).toHaveCount(0);
      }
    } finally { await guest.close(); }
    await switchRole(`Seller:shop:${privateShop.id}`);
    await page.goto('/san-pham-nhap');
    await page.getByRole('button', { name: 'Mở bán lại' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('Bản trùng đang liên kết');
    await page.screenshot({ path: info.outputPath('chan-mo-ban-trung.png'), fullPage: true });
    await switchRole(`Producer:self:${producer}`);
    await page.goto('/lien-ket-san-pham');
    await page.getByLabel('Phương án hàng tồn').fill('Trả hàng mẫu còn lại');
    await page.getByLabel('Phương án đơn đang thực hiện').fill('HTX tiếp tục xử lý đơn cũ');
    await page.getByRole('button', { name: 'Đề xuất rút sản phẩm' }).click();
    await expect(page.getByRole('status')).toBeVisible();
    await expect(page.getByText(/Có hiệu lực/)).toBeVisible();
    await htx.reload();
    await htx.getByRole('button', { name: 'Đồng ý kết thúc' }).click();
    await expect(htx.getByText(/Đã kết thúc/)).toBeVisible();
    await expect(htx.getByText(/HTX tiếp tục xử lý đơn cũ/)).toBeVisible();
    await htx.screenshot({ path: info.outputPath('lien-ket-san-pham.png'), fullPage: true });
    await switchRole(`Seller:shop:${privateShop.id}`);
    await page.goto('/san-pham-nhap');
    await page.getByRole('button', { name: 'Mở bán lại' }).click();
    await expect(page.getByRole('button', { name: 'Dừng nhận đơn mới' })).toBeVisible();
    await expect.poll(async () => (await (await search()).json()).items.map((item: { id: string }) => item.id)).toEqual([ownProduct.id]);
  } finally { await Promise.all([manager.close(), moderator.close()]); await close(); }
});
