import { expect, test } from '@playwright/test';
import { desc, eq } from 'drizzle-orm';
import { closeSettlement, settlementDetails } from '../../src/server/finance';
import {
  checkoutOrders,
  checkoutPayments,
  inventoryLots,
  settlementPeriods,
  shippedLots,
} from '../../src/server/schema';
import { scanQr, testPool, cooperative, customer, session } from './p0-flow';
for (const mode of ['cod', 'common', 'mixed'])
  test('T64 · HTX · ' + mode, async ({ page, context, baseURL }, info) => {
    test.setTimeout(100000);
    const { db, close } = testPool();
    try {
      const { seller, shop, catalog, members } = await cooperative(db, page, baseURL!);
      const buyer = await customer(db);
      await session(db, page, baseURL!, buyer.id);
      for (const { product } of catalog) {
        await page.goto('/');
        await page.getByLabel('Tìm đặc sản').fill(product.published!.name);
        await page.getByRole('button', { name: 'Tìm kiếm' }).click();
        await page
          .locator('a[href^="/san-pham/' + product.id + '"]')
          .first()
          .click();
        if (product.id === catalog[0].product.id)
          await expect(page.getByText(/OCOP 3 sao/).first()).toBeVisible({ timeout: 2500 });
        await page.getByRole('button', { name: 'Thêm vào giỏ đã công bố' }).click();
        await expect(page.getByRole('link', { name: /Đã thêm/ })).toBeVisible();
      }
      await page.goto('/');
      await page.getByRole('link', { name: 'Giỏ hàng', exact: true }).first().click();
      await expect(page.getByLabel('Địa chỉ đã lưu')).toContainText('Huế');
      await page.getByRole('button', { name: 'Xem đơn dự kiến' }).click();
      await expect(page.getByText(/Tổng 230.000 đ/)).toBeVisible();
      await expect(page.getByText(/Tổng 320.000 đ/)).toBeVisible();
      await expect(page.getByText('Tổng cần trả 550.000 đ')).toBeVisible();

      if (mode === 'common') await page.getByLabel('Trả chung').selectOption('vietqr');
      if (mode === 'mixed')
        await page
          .getByRole('article')
          .filter({ hasText: 'Tổng 320.000 đ' })
          .getByRole('combobox')
          .selectOption('vietqr');
      await page.getByRole('button', { name: 'Xác nhận đặt hàng' }).click();
      await expect(page.getByRole('heading', { name: 'Đơn của tôi' })).toBeVisible();
      await expect(page.getByRole('heading', { level: 3, name: /^Đơn / })).toHaveCount(2);
      if (mode !== 'cod') {
        await page.getByLabel('Số tiền mẫu').fill(mode === 'common' ? '550000' : '320000');
        await page.getByRole('button', { name: 'Gửi kết quả thanh toán mẫu' }).click();
        await expect(page.getByText(/Đã thu 320.000 đ/)).toBeVisible();
      } else await expect(page.getByText(/COD cần thu · 320.000 đ/)).toBeVisible();
      await expect(
        page.getByText(mode === 'common' ? /Đã thu 230.000 đ/ : /COD cần thu · 230.000 đ/),
      ).toBeVisible();
      await page.screenshot({ path: info.outputPath(mode + '.png'), fullPage: true });
      const orders = await db
        .select()
        .from(checkoutOrders)
        .where(eq(checkoutOrders.shop, shop.id))
        .orderBy(checkoutOrders.total);
      expect(orders.map((o) => o.total)).toEqual([230000, 320000]);
      expect(orders[1].batch).toBe(orders[0].batch);
      const receipts = await db
        .select()
        .from(checkoutPayments)
        .where(eq(checkoutPayments.batch, orders[0].batch));
      if (mode === 'cod') expect(receipts).toHaveLength(0);
      else
        expect(receipts).toMatchObject([
          {
            method: 'vietqr',
            amount: mode === 'common' ? 550000 : 320000,
            receivedAt: expect.any(Date),
          },
        ]);
      for (const order of orders) {
        const cash = mode === 'cod' || (mode === 'mixed' && order.total === 230000);
        expect(order.snapshot.method).toBe(cash ? 'cod' : 'vietqr');
        expect(order.payment).toBe(cash ? null : receipts[0].id);
        expect(order.captured).toBe(cash ? 0 : order.total);
      }

      await session(db, page, baseURL!, seller.id, 'Seller:shop:' + shop.id);
      await page.goto('/don-ban');
      for (const amount of [230000, 320000]) {
        const form = page.getByRole('form').filter({ hasText: amount.toLocaleString('vi-VN') + ' đ' });
        const click = (name: string) => form.getByRole('button', { name, exact: true }).click();
        await click('Xác nhận đơn');
        await click('Tạo mã vận đơn');
        await expect(form).toContainText('Vận đơn MV-');
        await click('Xác nhận đã bàn giao');
        await expect(form).toContainText('Lô thực xuất');
        await click('Xác nhận giao đủ mẫu');
        await expect(form.getByText('Xác nhận giao đủ mẫu')).toHaveCount(0);
        if (mode === 'common' || (mode === 'mixed' && amount === 320000)) continue;
        await form.getByLabel('Tiền thực thu').fill(String(amount));
        await click('Đối chiếu COD');
        await expect(form).toContainText('Đã đối chiếu COD');
      }
      await session(db, page, baseURL!, buyer.id);
      await page.goto('/don-hang');
      await expect(page.getByText(/Đã thu COD/)).toHaveCount(mode === 'cod' ? 2 : mode === 'mixed' ? 1 : 0);
      for (const product of ['Dâu', 'Cà phê']) {
        const order = page.locator('article').filter({ hasText: product });
        await order.getByText('Đã nhận đủ hàng').click();
        await expect(order.getByText('Đã nhận đủ hàng')).toHaveCount(0);
      }
      const rating = page.locator('form').filter({ hasText: 'Cà phê' }).filter({ hasText: 'Gửi đánh giá' });
      await rating.getByLabel('Điểm từ 1 đến 5').fill('5');
      await rating.getByLabel('Nhận xét công khai').fill('Đúng sản phẩm mẫu');
      await rating.getByText('Gửi đánh giá').click();
      await expect(page.getByText('Sửa một lần trong 7 ngày')).toBeVisible();
      await page.screenshot({ path: info.outputPath(mode + '-delivered.png'), fullPage: true });
      await session(db, page, baseURL!, seller.id, 'Seller:shop:' + shop.id);
      await page.goto('/tong-quan');
      for (const [metric, value] of [
        ['GMV', '550.000'],
        ['Hoa hồng', '16.500'],
        ['Chờ đối soát', '533.500'],
      ]) {
        await expect(
          page.locator('dt').filter({ hasText: metric }).locator('..').locator('strong'),
        ).toHaveText(value + ' đ');
      }
      await page.screenshot({ path: info.outputPath('dashboard.png'), fullPage: true });
      await page.goto('/tai-chinh');
      const expected = [
        { order: orders[0].id, goods: 230000, commission: 6900, net: 223100 },
        { order: orders[1].id, goods: 320000, commission: 9600, net: 310400 },
      ];
      for (const line of expected) {
        const card = page.getByRole('article', { name: 'Tài chính ' + line.order });
        await expect(card).toContainText('Đã thu: ' + line.goods.toLocaleString('vi-VN') + ' đ');
        await expect(card).toContainText('Hoa hồng 3%: ' + line.commission.toLocaleString('vi-VN') + ' đ');
        await expect(card).toContainText('Phần người bán: ' + line.net.toLocaleString('vi-VN') + ' đ');
        await expect(card).toContainText('Đủ điều kiện');
      }
      await page.screenshot({ path: info.outputPath('finance.png'), fullPage: true });
      await page.goto('/bao-cao?kind=members');
      const shipped = await db
        .select({
          sku: shippedLots.sku,
          order: shippedLots.order,
          remaining: inventoryLots.quantity,
          lot: shippedLots.lot,
          code: inventoryLots.code,
          producer: shippedLots.producer,
          quantity: shippedLots.quantity,
        })
        .from(shippedLots)
        .innerJoin(checkoutOrders, eq(checkoutOrders.id, shippedLots.order))
        .innerJoin(inventoryLots, eq(inventoryLots.id, shippedLots.lot))
        .where(eq(checkoutOrders.shop, shop.id));
      expect(shipped).toHaveLength(3);
      for (const [index, { sku, product }] of catalog.entries()) {
        const member = members[index === 0 ? 0 : 1];
        expect(shipped.find((l) => l.sku === sku.id)).toMatchObject({
          producer: member.id,
          order: orders[index === 0 ? 0 : 1].id,
          remaining: 5,
          code: 'LO-' + sku.code,
          quantity: 1,
        });
        const row = page.getByRole('row').filter({ hasText: product.published!.name });
        const price = sku.price.toLocaleString('vi-VN');
        await expect(row.getByRole('cell')).toHaveText([
          member.id,
          product.published!.name,
          '6',
          '1',
          '0',
          'Theo lô',
          price,
          '0',
          price,
        ]);
      }
      await page.screenshot({ path: info.outputPath('members.png'), fullPage: true });
      await context.clearCookies();
      for (const line of shipped) {
        await page.goto('/truy-xuat/' + line.lot);
        await expect(page.getByRole('heading', { name: 'Truy xuất lô ' + line.code })).toBeVisible();
        await scanQr(page, line.lot);
        await expect(page.getByRole('heading', { name: 'Truy xuất lô ' + line.code })).toBeVisible();
        await page.screenshot({
          path: info.outputPath('qr-' + catalog.findIndex((c) => c.sku.id === line.sku) + '.png'),
          fullPage: true,
        });
      }
      // The settlement job covers the entire platform. Roll back its period so concurrent specs keep their own timeline.
      const rollback = new Error('T64 rollback');
      await db
        .transaction(async (tx) => {
          const [last] = await tx
            .select()
            .from(settlementPeriods)
            .orderBy(desc(settlementPeriods.cutoff))
            .limit(1);
          const at = new Date(Math.max(Date.now(), last ? Date.parse(last.cutoff) : 0) + 14 * 86400000);
          const paid = await closeSettlement(tx, at);
          expect(paid.find((p) => p.shop === shop.id)).toMatchObject({ net: 533500, paid: 533500, carry: 0 });
          const rows = await settlementDetails(tx, shop.id);
          expect(rows).toHaveLength(2);
          for (const line of expected) expect(rows.find((r) => r.order === line.order)).toMatchObject(line);
          const replay = await closeSettlement(tx, at);
          expect(replay.find((p) => p.shop === shop.id)?.id).toBe(paid.find((p) => p.shop === shop.id)?.id);
          expect(await settlementDetails(tx, shop.id)).toHaveLength(2);
          throw rollback;
        })
        .catch((error) => {
          if (error !== rollback) throw error;
        });
      expect(await settlementDetails(db, shop.id)).toHaveLength(0);
    } finally {
      await close();
    }
  });
