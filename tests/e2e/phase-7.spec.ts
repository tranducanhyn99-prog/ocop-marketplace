import { expect, test } from '@playwright/test';
import { eq } from 'drizzle-orm';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, checkoutOrders, checkoutPayments, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, shops, users } from '../../src/server/schema';

test('checkout separates orders and reconciles a common payment; concurrent API checkout cannot oversell', async ({page,context,request,baseURL},info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close} = connectDb(url);
  try {
    const [seller,buyer,rival] = await db.insert(users).values(Array.from({length:3},() => ({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{name:'HTX kiểm thử'},files:{}}).returning();
    const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID(),activatedAt:new Date()}).returning();
    await db.insert(deliveryRoutes).values({shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0});
    const addresses = await db.insert(customerAddresses).values([buyer,rival].map(user => ({owner:user.id,category:'Nhà riêng',address:'Địa chỉ mô phỏng, Huế',province:'46'}))).returning();
    await db.insert(phoneChecks).values([buyer,rival].map(user => ({owner:user.id,phone:'0900000000',verifiedAt:new Date()})));
    const fresh = {name:'Dâu thử nghiệm',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const regular = {...fresh,name:'Cà phê thử nghiệm',category:'Đồ uống' as const};
    const catalog = await Promise.all([fresh,regular].map(async (content,i) => {
      const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
      const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:`SKU-${i}`,price:i ? 320000 : 230000,package:'Hộp',grams:500}).returning();
      await db.insert(inventoryLots).values({sku:sku.id,quantity:6,code:`LO-${i}`});
      return {product,sku};
    }));
    const token = await issue(db,buyer.id,'session');
    await context.addCookies([{name:'mv-session',value:token,url:baseURL!,httpOnly:true}]);
    for (const {product} of catalog) {
      await page.goto(`/san-pham/${product.id}`);
      await page.getByRole('button',{name:'Thêm vào giỏ đã công bố'}).click();
      await expect(page.getByRole('link',{name:/Đã thêm/})).toBeVisible();
    }
    await page.getByRole('link',{name:/Đã thêm/}).click();
    await expect(page.getByLabel('Địa chỉ đã lưu')).toContainText('Huế');
    await page.getByRole('button',{name:'Xem đơn dự kiến'}).click();
    await expect(page.getByText(/Tổng 230.000 đ/)).toBeVisible();
    await expect(page.getByText(/Tổng 320.000 đ/)).toBeVisible();
    await page.getByLabel('Trả chung').selectOption('vietqr');
    await page.screenshot({path:info.outputPath('tach-don.png'),fullPage:true});
    await page.getByRole('button',{name:'Xác nhận đặt hàng'}).click();
    await expect(page.getByRole('heading',{name:'Đơn của tôi'})).toBeVisible();
    const qr = page.getByRole('img',{name:'Mã QR thanh toán mô phỏng'});
    const qrUrl = (await qr.getAttribute('src'))!;
    expect((await context.request.get(qrUrl)).headers()['content-type']).toContain('image/svg+xml');
    expect((await request.get(qrUrl)).status()).toBe(401);
    await page.getByLabel('Số tiền mẫu').fill('550001');
    await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
    await expect(page.getByRole('status')).toContainText('không khớp');
    await page.getByLabel('Số tiền mẫu').fill('550000');
    await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
    await expect(page.getByText(/Đã thu 230.000 đ/)).toBeVisible();
    await expect(page.getByText(/Đã thu 320.000 đ/)).toBeVisible();
    await page.screenshot({path:info.outputPath('doi-chieu-thu.png'),fullPage:true});

    await db.update(users).set({producer:true}).where(eq(users.id,buyer.id));
    await page.goto('/khong-gian');
    const switchRole = async (role:string) => {
      await page.getByLabel('Vai trò và phạm vi').selectOption(`${role}:self:${buyer.id}`);
      await page.getByRole('button',{name:'Chuyển vai trò'}).click();
      await expect(page.locator('main strong').filter({hasText:new RegExp(`^${role}$`)})).toBeVisible();
    };
    await switchRole('Producer');
    expect((await context.request.post('/api/checkout',{data:{action:'preview'}})).status()).toBe(403);
    expect((await context.request.get(qrUrl)).status()).toBe(403);
    await page.goto('/don-hang');
    await expect(page).toHaveURL(/khong-gian/);
    await switchRole('Customer');
    await page.goto('/don-hang');
    const attempts = await Promise.all([buyer,rival].map(async (user,i) => {
      const session = i ? await issue(db,user.id,'session') : token;
      const post = (data:object) => request.post('/api/checkout',{headers:{cookie:`mv-session=${session}`},data});
      const selection = {address:addresses.find(a => a.owner === user.id)!.id,province:'46',service:'standard',lines:[{sku:catalog[0].sku.id,quantity:4}]};
      const quote = await post({action:'preview',...selection});
      expect(quote.status()).toBe(200);
      const {revision} = await quote.json();
      const payload={action:'confirm',...selection,accepted:revision,key:crypto.randomUUID(),common:'vietqr'};
      return {confirm:()=>post(payload),post};
    }));
    // Preview both accounts before the two confirmation calls reach the API.
    const results = await Promise.all(attempts.map(({confirm}) => confirm()));
    expect(results.map(r => r.status()).sort()).toEqual([200,409]);
    expect(await results.find(r => r.status() === 409)!.json()).toMatchObject({preview:{blocked:[{available:1}]}});
    const won=results.findIndex(r=>r.status()===200);
    const batch=await results[won].json();
    const replay=await attempts[won].confirm();
    expect(await replay.json()).toEqual(batch);
    const past = new Date(Date.now()-60_000);
    await db.update(checkoutOrders).set({expiresAt:past}).where(eq(checkoutOrders.batch,batch.id));
    const [late]=await db.update(checkoutPayments).set({expiresAt:past}).where(eq(checkoutPayments.batch,batch.id)).returning();
    const receipt={action:'demo-payment',id:late.id,reference:late.id,amount:late.amount};
    for (let i=0;i<2;i++) expect((await attempts[won].post(receipt)).status()).toBe(200);
    const lateOrders=await db.select().from(checkoutOrders).where(eq(checkoutOrders.batch,batch.id));
    expect(lateOrders).toMatchObject([{status:'expired',captured:0,reviewAmount:late.amount}]);

    const freshOrder = page.getByRole('article').filter({hasText:'Dâu thử nghiệm'}).filter({hasText:'Đã thu 230.000 đ'});
    await freshOrder.getByRole('button',{name:'Hủy riêng đơn này'}).click();
    await expect(freshOrder.getByText(/Hoàn tiền: 230.000 đ/)).toBeVisible();
    await expect(page.getByText(/Đã thu 320.000 đ/)).toBeVisible();
    await page.screenshot({path:info.outputPath('huy-va-cho-hoan.png'),fullPage:true});
    await context.addCookies([{name:'mv-session',value:await issue(db,seller.id,'session'),url:baseURL!,httpOnly:true},
      {name:'mv-active-role',value:`Seller:shop:${shop.id}`,url:baseURL!,httpOnly:true}]);
    await page.goto('/don-ban');
    const ready = page.getByRole('form').filter({hasText:'320.000 đ'});
    await ready.getByRole('button',{name:'Xác nhận đơn',exact:true}).click();
    await expect(ready.getByRole('button',{name:'Tạo mã vận đơn'})).toBeVisible();
    await ready.getByRole('button',{name:'Tạo mã vận đơn'}).click();
    await expect(ready.getByText(/Vận đơn MV-/)).toBeVisible();
    await ready.getByRole('button',{name:'Xác nhận đã bàn giao'}).click();
    await ready.getByRole('button',{name:'Xác nhận giao đủ mẫu'}).click();
    await expect(ready.getByText(/delivered/)).toBeVisible();
    await context.addCookies([{name:'mv-session',value:token,url:baseURL!,httpOnly:true}]);
    await page.goto('/don-hang');
    const delivered = page.getByRole('article').filter({hasText:'Cà phê thử nghiệm'});
    await delivered.getByLabel('Số lượng đổi trả').fill('1');
    await delivered.getByLabel('Lý do đổi trả').fill('Hộp mẫu bị hỏng');
    await delivered.getByLabel('Bằng chứng riêng').setInputFiles({name:'sample.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW9sAAAAASUVORK5CYII=','base64')});
    await delivered.getByRole('button',{name:'Gửi hồ sơ hậu mãi'}).click();
    const privateUrl = (await delivered.getByRole('link',{name:'Tải bằng chứng riêng'}).getAttribute('href'))!;
    expect((await context.request.get(privateUrl)).headers()['content-disposition']).toBe('attachment');
    expect((await request.get(privateUrl)).status()).toBe(401);
    await page.goto('/khong-gian');
    await switchRole('Producer');
    expect((await context.request.get(privateUrl)).status()).toBe(404);
    await switchRole('Customer');
    expect((await context.request.get(privateUrl)).status()).toBe(200);
    await page.screenshot({path:info.outputPath('ho-so-hau-mai.png'),fullPage:true});
    await page.goto('/thong-bao?person='+seller.id);
    await expect(page.getByText('Không có thông báo phù hợp.')).toBeVisible();
    await expect(page.getByLabel('Người phụ trách')).not.toContainText(seller.id.slice(0,8));
    const [support]=await db.insert(users).values({email:crypto.randomUUID()+'@example.org',verified:true,platform:'SupportStaff'}).returning();
    await context.addCookies([
      {name:'mv-session',value:await issue(db,support.id,'session'),url:baseURL!},
      {name:'mv-active-role',value:'SupportStaff:platform:',url:baseURL!}
    ]);
    await page.goto('/thong-bao');
    await page.getByLabel('Bộ phận').selectOption('CSKH');
    await page.getByLabel('Người phụ trách').selectOption(seller.id);
    await page.getByRole('button',{name:'Lọc thông báo'}).click();
    await expect(page.getByRole('article')).toHaveCount(1);
    await expect(page.getByRole('article')).toContainText(seller.id.slice(0,8));
    await page.screenshot({path:info.outputPath('loc-ca-nhan.png'),fullPage:true});
  } finally { await close(); }
});
