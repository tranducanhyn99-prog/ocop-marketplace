import { expect, test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { applications, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, shops, users } from '../../src/server/schema';

for(const mode of ['cod','common','mixed']) test('T64 · HTX · '+mode, async ({page,context,baseURL},info) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close} = connectDb(url);
  try {
    const [seller,buyer] = await db.insert(users).values(Array.from({length:2},() => ({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{kind:'HTX',province:'46',name:'HTX kiểm thử'},files:{}}).returning();
    const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID(),activatedAt:new Date()}).returning();
    await db.insert(deliveryRoutes).values({shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0});
    await db.insert(customerAddresses).values({owner:buyer.id,category:'Nhà riêng',address:'Địa chỉ mô phỏng, Huế',province:'46'}).returning();
    await db.insert(phoneChecks).values({owner:buyer.id,phone:'0900000000',verifiedAt:new Date()});
    const fresh = {name:'Dâu thử nghiệm',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const regular = {...fresh,name:'Cà phê thử nghiệm',category:'Đồ uống' as const};
    const catalog = await Promise.all([fresh,regular,{...regular,name:"Mật ong thử nghiệm"}].map(async (content,i) => {
      const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
      const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:`SKU-${i}`,price:[230000,120000,200000][i],package:'Hộp',grams:500}).returning();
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

    if(mode==='common') await page.getByLabel('Trả chung').selectOption('vietqr');
    if(mode==='mixed') await page.getByRole('article').filter({hasText:'Tổng 320.000 đ'}).getByRole('combobox').selectOption('vietqr');
    await page.getByRole('button',{name:'Xác nhận đặt hàng'}).click();
    await expect(page.getByRole('heading',{name:'Đơn của tôi'})).toBeVisible();
    await expect(page.getByRole('heading',{level:3,name:/^Đơn /})).toHaveCount(2);
    if(mode!=='cod'){
      await page.getByLabel('Số tiền mẫu').fill(mode==='common'?'550000':'320000');
      await page.getByRole('button',{name:'Gửi kết quả thanh toán mẫu'}).click();
      await expect(page.getByText(/Đã thu 320.000 đ/)).toBeVisible();
    } else await expect(page.getByText(/COD cần thu · 320.000 đ/)).toBeVisible();
    await expect(page.getByText(mode==='common'?/Đã thu 230.000 đ/:/COD cần thu · 230.000 đ/)).toBeVisible();
    await page.screenshot({path:info.outputPath(mode+'.png'),fullPage:true});
    if(mode!=='cod') return;
    await context.addCookies([{name:'mv-session',value:await issue(db,seller.id,'session'),url:baseURL!,httpOnly:true},
      {name:'mv-active-role',value:'Seller:shop:'+shop.id,url:baseURL!,httpOnly:true}]);
    await page.goto('/don-ban');
    for(const amount of [230000,320000]){
      const form=page.getByRole('form').filter({hasText:amount.toLocaleString('vi-VN')+' đ'});
      const click=(name:string)=>form.getByRole('button',{name,exact:true}).click();
      await click('Xác nhận đơn');
      await click('Tạo mã vận đơn');
      await expect(form).toContainText('Vận đơn MV-');
      await click('Xác nhận đã bàn giao');
      await expect(form).toContainText('Lô thực xuất');
      await click('Xác nhận giao đủ mẫu');
      await form.getByLabel('Tiền thực thu').fill(String(amount));
      await click('Đối chiếu COD');
      await expect(form).toContainText('Đã đối chiếu COD');
    }
    await context.addCookies([{name:'mv-session',value:token,url:baseURL!,httpOnly:true},
      {name:'mv-active-role',value:'Customer:self:'+buyer.id,url:baseURL!}]);
    await page.goto('/don-hang');
    await expect(page.getByText(/Đã thu COD/)).toHaveCount(2);
    const rating=page.locator('form').filter({hasText:'Cà phê'}).filter({hasText:'Gửi đánh giá'});
    await rating.getByLabel('Điểm từ 1 đến 5').fill('5');
    await rating.getByLabel('Nhận xét công khai').fill('Đúng sản phẩm mẫu');
    await rating.getByText('Gửi đánh giá').click();
    await expect(page.getByText('Sửa một lần trong 7 ngày')).toBeVisible();
    await page.screenshot({path:info.outputPath('cod-delivered.png'),fullPage:true});
  } finally {await close();}
});
