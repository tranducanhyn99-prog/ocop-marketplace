import { expect, test } from '@playwright/test';
import { issue } from '../../src/server/account';
import { connectDb } from '../../src/server/db';
import { dispatch } from '../../src/server/dispatch';
import { applications, checkoutBatches, checkoutOrders, inventoryLots, products, productSkus, shippedLots, shops, users } from '../../src/server/schema';

test('buyer can request a return for the two units received after final short delivery', async ({page,context,baseURL}) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url !== process.env.DATABASE_URL || !['/mienviet_test','/mienviet_ci'].includes(new URL(url).pathname)) throw new Error('Dedicated test database required.');
  const {db,close} = connectDb(url);
  try {
    const [seller,buyer] = await db.insert(users).values([0,1].map(() => ({email:`${crypto.randomUUID()}@example.org`,verified:true}))).returning();
    const [app] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
    const [shop] = await db.insert(shops).values({owner:seller.id,application:app.id,registration:crypto.randomUUID()}).returning();
    const content = {name:'Dâu giao thiếu mẫu',category:'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await db.insert(productSkus).values({shop:shop.id,product:product.id,code:'DAU',price:115000,package:'Hộp',grams:500}).returning();
    const [lot] = await db.insert(inventoryLots).values({sku:sku.id,code:'LO',quantity:0}).returning();
    const [batch] = await db.insert(checkoutBatches).values({owner:buyer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
    const [order] = await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:345000,status:'shipped',shippedAt:new Date(),
      snapshot:{address:'Mẫu',province:'46',service:'standard',eta:new Date(Date.now()+3600000).toISOString(),goods:345000,fee:0,commissionBasisPoints:300,method:'cod',deliveryClass:'fresh',
        lines:[{sku:sku.id,code:sku.code,product:product.id,name:content.name,unitPrice:115000,quantity:3,grams:500,remainingHours:0}]}}).returning();
    await db.insert(shippedLots).values({order:order.id,lot:lot.id,sku:sku.id,quantity:3});
    await dispatch(db,shop.id,order.id,'short','first',new Date(),undefined,{[sku.id]:2});
    await dispatch(db,shop.id,order.id,'failed','second');
    await dispatch(db,shop.id,order.id,'failed','second');
    await context.addCookies([{name:'mv-session',value:await issue(db,buyer.id,'session'),url:baseURL!,httpOnly:true}]);
    await page.goto('/don-hang');
    const details = page.getByRole('article').filter({has:page.getByRole('heading',{name:`Đơn ${order.id}`,exact:true})});
    await details.getByLabel('Số lượng đổi trả').fill('2');
    await details.getByLabel('Lý do đổi trả').fill('Hai hộp đã nhận cần đổi trả');
    await details.getByRole('button',{name:'Gửi hồ sơ hậu mãi'}).click();
    await expect(details.getByText(/Tra soát giao thiếu: 1 đơn vị/)).toHaveCount(1);
    await expect(details.getByText(/Hồ sơ hậu mãi: 2 đơn vị/)).toBeVisible();
    await expect(details.getByText(/Đang chuyển hoàn/)).toBeVisible();
    await expect(details.getByRole('button',{name:'Đã nhận đủ hàng'})).toHaveCount(0);
    await expect(details.getByText(/Hoàn tiền:/)).toHaveCount(0);
  } finally { await close(); }
});
