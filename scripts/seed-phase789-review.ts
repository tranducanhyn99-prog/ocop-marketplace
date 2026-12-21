import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { config } from 'dotenv';
import { encode } from '../src/server/account';
import { connectDb } from '../src/server/db';
import { monday, vietnamMidnight } from '../src/server/finance';
import { applications, checkoutBatches, checkoutOrders, cooperativeRecords, customerAddresses, deliveryRoutes, inventoryLots, invitations, orderCases, phoneChecks, products, productSkus, refunds, shippedLots, shops, users } from '../src/server/schema';

async function main() {
  const env = process.env.MIENVIET_ENV_FILE ? config({path:process.env.MIENVIET_ENV_FILE, processEnv:{}, quiet:true}).parsed ?? {} : process.env;
  const url = new URL(env.DATABASE_URL ?? 'postgres://invalid/');
  if (env.APP_ENV !== 'demo' || env.POSTGRES_DB !== 'mienviet_demo' || url.protocol !== 'postgresql:' && url.protocol !== 'postgres:' ||
      url.hostname !== '127.0.0.1' || url.port !== '55434' || url.pathname !== '/mienviet_demo') {
    throw new Error('Chỉ thêm dữ liệu trên PostgreSQL demo cục bộ mienviet_demo:55434.');
  }
  const run = randomUUID().slice(0,8);
  const password = randomUUID();
  const encoded = await encode(password);
  const demo = [{role:'buyer'}, {role:'seller'}, {role:'finance'}, {role:'warehouse'}, {role:'support',platform:'SupportStaff'}, {role:'producer-a'}, {role:'producer-b'}];
  const {db,close} = connectDb(url.href);
  try {
    const result = await db.transaction(async tx => {
      const result = await tx.execute<{name:string}>(sql`select current_database() as name`);
      if (result.rows[0]?.name !== 'mienviet_demo') throw new Error('Sai cơ sở dữ liệu demo.');
      const accounts = await tx.insert(users).values(demo.map(r=>({email:`review-${r.role}-${run}@example.org`,password:encoded,platform:r.platform,verified:true,producer:r.role.startsWith('producer')}))).returning();
      const [buyer,seller,finance,warehouse,,a,b] = accounts;
      const [app] = await tx.insert(applications).values({owner:seller.id,state:'approved',profile:{name:`[MÔ PHỎNG] HTX rà soát ${run}`,kind:'HTX'},files:{}}).returning();
      const [shop] = await tx.insert(shops).values({owner:seller.id,application:app.id,registration:`REVIEW-${run}`,activatedAt:new Date()}).returning();
      await tx.insert(invitations).values([{shop:shop.id,member:finance.id,status:'active',role:'FinanceStaff'},{shop:shop.id,member:warehouse.id,status:'active',role:'WarehouseStaff'}]);
      await tx.insert(cooperativeRecords).values([a,b].map(p=>({producer:p.id,cooperative:shop.id,status:'active',kind:'membership',sender:'cooperative'})));
      await tx.insert(customerAddresses).values([{owner:buyer.id,address:'Địa chỉ giả lập số 1',category:'Nhà riêng',province:'46',isDefault:true},{owner:buyer.id,address:'Địa chỉ giả lập số 2',category:'Nhà riêng',province:'01'}]);
      await tx.insert(phoneChecks).values({owner:buyer.id,phone:'0900000000',verifiedAt:new Date()});
      await tx.insert(deliveryRoutes).values([{shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0},{shop:shop.id,province:'01',service:'standard',hours:8,baseFee:20000,feePerKg:0}]);
      const listings = [];
      for (const [i,name] of ['Dâu thử nghiệm','Cà phê thử nghiệm','Mật ong đã giao để đối chiếu'].entries()) {
        const content = {name:`[MÔ PHỎNG] ${name} ${run}`,category:i===0?'Nông sản' as const:'Thực phẩm chế biến' as const,tags:'demo',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
        const [product] = await tx.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
        const [sku] = await tx.insert(productSkus).values({shop:shop.id,product:product.id,code:`DEMO-${i}-${run}`,grams:500,package:'Hộp',price:[230000,320000,50000][i]}).returning();
        listings.push({product,sku,content});
        if (i<2) await tx.insert(inventoryLots).values({sku:sku.id,producer:seller.id,code:`LO-${run}`,quantity:5,receivedQuantity:5});
      }
      const past = new Date(+vietnamMidnight(monday(new Date())) - 2*86_400_000);
      const honey = listings[2];
      const batches = await tx.insert(inventoryLots).values([{sku:honey.sku.id,producer:a.id,code:'LO-A',quantity:0,receivedQuantity:6,receivedAt:past},{sku:honey.sku.id,producer:b.id,code:'LO-B',quantity:0,receivedQuantity:4,receivedAt:past}]).returning();
      const [batch] = await tx.insert(checkoutBatches).values({owner:buyer.id,key:randomUUID(),request:`review-${run}`,createdAt:past}).returning();
      const [order] = await tx.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:530000,captured:530000,codCapturedAt:past,status:'completed',deliveredAt:past,completedAt:past,
        snapshot:{address:'Địa chỉ giả lập số 1',province:'46',service:'standard',eta:past.toISOString(),goods:500000,fee:30000,commissionBasisPoints:300,method:'cod',lines:[{sku:honey.sku.id,code:honey.sku.code,product:honey.product.id,name:honey.content.name,unitPrice:50000,quantity:10,grams:500,remainingHours:0}]}}).returning();
      await tx.insert(shippedLots).values(batches.map((lot,i)=>({order:order.id,sku:honey.sku.id,lot:lot.id,producer:lot.producer,quantity:[6,4][i]})));
      const [entry] = await tx.insert(orderCases).values({order:order.id,sku:honey.sku.id,lot:batches[1].id,quantity:2,kind:'return',status:'approved',reason:'Mô phỏng hoàn 2 hộp từ lô B',createdAt:past,resolvedAt:past}).returning();
      await tx.insert(refunds).values({order:order.id,key:`case:${entry.id}`,case:entry.id,method:'cod',goods:100000,shipping:0,status:'completed',reason:'Đã hoàn tiền mẫu',createdAt:past,completedAt:past});
      return {links:listings.slice(0,2).map(l=>`/san-pham/${l.product.id}`),order:order.id,shop:shop.id};
    });
    console.log(`Đã thêm bộ nghiệm thu mô phỏng ${run}; không xóa hoặc sửa dữ liệu cũ.`);
    if (!process.argv.includes('--quiet')) {
      console.log(`Đăng nhập các tài khoản review-{buyer|seller|finance|warehouse|support}-${run}@example.org với mật khẩu demo: ${password}`);
      console.log(`Gian hàng ${result.shop} · đơn tài chính mẫu ${result.order}`);
      console.log(result.links.join('\n'));
    }
  } finally { await close(); }
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Không thể tạo bộ dữ liệu mô phỏng.'); process.exitCode=1; });
