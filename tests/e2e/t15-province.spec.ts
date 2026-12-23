import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, cooperativeRecords, shops, users, productionSites } from '../../src/server/schema';
import { changeCooperative } from '../../src/server/cooperative';

test('T15 · moderator cannot move an HTX until its last membership ends', async ({
  page,
  context,
  baseURL,
}) => {
  const url = process.env.TEST_DATABASE_URL;
  if (
    !url ||
    url !== process.env.DATABASE_URL ||
    !['/mienviet_test', '/mienviet_ci'].includes(new URL(url).pathname)
  )
    throw Error('Dedicated test database required.');
  const { db, close } = connectDb(url);
  try {
    const account = () => ({ email: randomUUID() + '@example.org', verified: true });
    const [owner, member, mod] = await db
      .insert(users)
      .values([account(), { ...account(), producer: true }, { ...account(), platform: 'Moderator' }])
      .returning();
    const profile = {
      name: 'Vườn ' + randomUUID(),
      kind: 'HTX',
      province: '46',
      registration: randomUUID(),
      direct: 'yes',
    };
    const [old] = await db
      .insert(applications)
      .values({ owner: owner.id, state: 'approved', files: {}, profile })
      .returning();
    const [store] = await db
      .insert(shops)
      .values({ owner: owner.id, application: old.id, registration: profile.registration })
      .returning();
    await db.insert(productionSites).values({ producer: member.id, province: '46', address: 'Huế' });
    const [link] = await db
      .insert(cooperativeRecords)
      .values({
        producer: member.id,
        cooperative: store.id,
        kind: 'membership',
        sender: 'producer',
        status: 'active',
      })
      .returning();
    await db
      .insert(applications)
      .values({ owner: owner.id, state: 'pending', files: {}, profile: { ...profile, province: '48' } });
    await context.addCookies([
      { name: 'mv-session', value: await issue(db, mod.id, 'session'), url: baseURL!, httpOnly: true },
    ]);
    const review = async () => {
      await page.goto('/kiem-duyet');
      const card = page.getByRole('article').filter({ hasText: profile.name });
      await expect(card).toContainText('Tỉnh/thành sản xuất · Đà Nẵng');
      await card.getByLabel('Lý do').fill('Kiểm tra hồ sơ');
      await card.locator('button[value="approved"]').click();
    };
    await review();
    await expect(page.getByRole('status')).toContainText('Kết thúc liên kết HTX đang hiệu lực');
    await page.goto('/gian-hang/' + store.id);
    await expect(page.getByText('HTX · Huế')).toBeVisible();
    await changeCooperative(
      db,
      { role: 'Producer', scope: { kind: 'self', id: member.id } },
      { action: 'leave', id: link.id },
    );
    await review();
    await expect(page.getByRole('status')).toContainText('Đã ghi nhận quyết định');
    await page.goto('/gian-hang/' + store.id);
    await expect(page.getByText('HTX · Đà Nẵng')).toBeVisible();
  } finally {
    await close();
  }
});
