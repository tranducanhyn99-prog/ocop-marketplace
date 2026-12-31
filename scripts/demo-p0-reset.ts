import { randomUUID } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { demoDatabaseUrl } from './demo-p0-guard';
import { demoDocument, resetDemoFiles } from './demo-p0-files';
import { readinessFixture } from './readiness-fixture';
import { encode } from '../src/server/account';
import { connectDb } from '../src/server/db';
import { taxonomy, applications, checkoutBatches, checkoutHolds, checkoutOrders, cooperativeRecords, customerAddresses, deliveryRoutes, inventoryLots, invitations, phoneChecks, productCertificates, productCooperations, productionSites, products, productSkus, readinessChecks, shops, shippedLots, users } from '../src/server/schema';

const places = [ ['01','Hà Nội','Cốm'], ['31','Hải Phòng','Bánh đa'], ['46','Huế','Trà sen'], ['48','Đà Nẵng','Mè xửng'], ['79','TP Hồ Chí Minh','Cà phê'], ['92','Cần Thơ','Gạo'], ['68','Lâm Đồng','Dâu tây'], ['56','Khánh Hòa','Mật ong'], ['24','Bắc Ninh','Bánh phu thê'], ['91','An Giang','Đường thốt nốt'] ] as const;

async function main() {
  const url = demoDatabaseUrl(process.env);
  await resetDemoFiles(process.cwd());
  const { db, close } = connectDb(url);
  try {
    const password = await encode('MienViet-demo-2026');
    await db.transaction(async tx => {
      const identity = await tx.execute<{name:string}>(sql`select current_database() as name`);
      if (identity.rows[0]?.name !== 'mienviet_p0_demo') throw new Error('Sai DB demo.');
      // Migration metadata lives in schema drizzle; only public application tables are reset.
      const tables = await tx.execute<{name:string}>(sql`select tablename as name from pg_tables where schemaname = 'public'`);
      if (!tables.rows.some(row => row.name === 'mv_user')) throw new Error('Chưa chạy migration.');
      const identifiers = sql.join(tables.rows.map(({name}) => sql.identifier(name)), sql`, `);
      await tx.execute(sql`truncate table ${identifiers} restart identity cascade`);
      // TRUNCATE also clears the reference data installed by 0019_t19.sql.
      const categoryNames = ['Nông sản', 'Thực phẩm chế biến', 'Đồ uống', 'Dược liệu và chăm sóc cá nhân', 'Thủ công', 'Quà tặng'];
      await tx.insert(taxonomy).values(categoryNames.map((name, i) => ({name, rank:i+1})));
      await tx.insert(readinessChecks).values(readinessFixture);
      const accounts = await tx.insert(users).values([
        ...Array.from({length:15},(_,i)=>({email:`demo-chuthe-${i+1}@example.org`,password,verified:true,producer:true})),
        ...['buyer','warehouse','order','finance','moderator','support','admin','superadmin'].map(role=>({email:`demo-${role}@example.org`,password,verified:true,...(['moderator','support','admin','superadmin'].includes(role)?{platform:({moderator:'Moderator',support:'SupportStaff',admin:'Admin',superadmin:'SuperAdmin'} as Record<string,string>)[role]}:{})})),
      ]).returning();
      const members=await tx.insert(users).values(Array.from({length:10},(_,i)=>({email:`demo-thanhvien-${i+1}@example.org`,password,verified:true,producer:true}))).returning();
      const buyer=accounts[15];
      const [rival] = await tx.insert(users).values({email:'demo-buyer-2@example.org',password,verified:true}).returning();
      await tx.insert(customerAddresses).values({owner:buyer.id,category:'Nhà riêng',address:'Địa chỉ mô phỏng số 1',province:'46',isDefault:true});
      await tx.insert(customerAddresses).values([{owner:buyer.id,category:'Nơi khác',address:'Địa chỉ mô phỏng Đà Nẵng',province:'48'}, {owner:rival.id,category:'Nhà riêng',address:'Địa chỉ mô phỏng Huế',province:'46',isDefault:true}]);
      await tx.insert(phoneChecks).values([buyer,rival].map(user => ({owner:user.id,phone:'0900000000',verifiedAt:new Date('2026-01-01T00:00:00Z')})));
      const listings: {shop:string;sku:string;product:string;name:string;code:string;lot:string;lotB?:string;producer:string}[]=[];
      for (let i=0;i<15;i++) {
        const [province,place,specialty]=places[i%places.length];
        const owner=accounts[i];
        const [app]=await tx.insert(applications).values({owner:owner.id,state:'approved',profile:{name:`[MÔ PHỎNG] ${i<10?'HTX':'Cơ sở'} ${place} ${i+1}`,kind:i<10?'HTX':'Cơ sở sản xuất',province,direct:'yes'},files:i===0 ? {origin:{key:demoDocument.key,size:Buffer.byteLength(demoDocument.content),type:'text/plain'}} : {}}).returning();
        const [shop]=await tx.insert(shops).values({owner:owner.id,application:app.id,registration:`MO-PHONG-${i+1}`,activatedAt:new Date('2026-01-01T00:00:00Z')}).returning();
        if (i<10) {
          await tx.insert(productionSites).values({producer:members[i].id,province,address:'Địa chỉ sản xuất mô phỏng'});
          await tx.insert(cooperativeRecords).values([{producer:members[i].id,cooperative:shop.id,kind:'membership',status:'active',sender:'cooperative',province,address:'Địa chỉ mô phỏng'}, {producer:members[i].id,cooperative:shop.id,kind:'consent',status:'allow',sender:'producer',province}]);
        }
        await tx.insert(deliveryRoutes).values({shop:shop.id,province,service:'standard',hours:24,baseFee:0,feePerKg:0});
        if (i===0) await tx.insert(deliveryRoutes).values([{shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0},{shop:shop.id,province:'48',service:'standard',hours:36,baseFee:0,feePerKg:0}]);
        if (i===0) await tx.insert(invitations).values(['WarehouseStaff','OrderStaff','FinanceStaff'].map((role,j)=>({shop:shop.id,member:accounts[16+j].id,status:'active',role})));
        for (let j=0;j<6;j++) {
          const scenarioNames = ['Dâu tây', 'Cà phê', 'Mật ong', 'Dâu tranh tồn'];
          const name=i===0 && j<4 ? `[MÔ PHỎNG] ${scenarioNames[j]}` : `[MÔ PHỎNG] ${specialty} ${place} ${j+1}`;
          const content={name,category:i===0 && (j===0 || j===3) ? 'Nông sản' as const : 'Thực phẩm chế biến' as const,tags:'demo',origin:place,storage:'Khô',ingredients:'Mẫu giả lập',process:'Mẫu giả lập',season:'Đang vào mùa' as const,photo:'' as const,...(i===0 && (j===0 || j===3) ? {maxDeliveryHours:24} : {})};
          const producer=i<10?members[i].id:owner.id;
          const [product]=await tx.insert(products).values({shop:shop.id,producer,draft:content,published:content,confirmed:true,reviewState:'approved',localApproval:new Date('2026-01-01T00:00:00Z')}).returning();
          if (i<10) await tx.insert(productCooperations).values({product:product.id,cooperative:shop.id,sender:'producer',status:'active',originEvidence:'Nguồn gốc mô phỏng'});
          const code=i===0 ? ['KICH-BAN-DAU','KICH-BAN-CA-PHE','KICH-BAN-MAT-ONG','KICH-BAN-TRANH-TON','KICH-BAN-THU-HOI','KICH-BAN-OCOP-HET-HAN'][j] : `DEMO-${i+1}-${j+1}`;
          const [sku]=await tx.insert(productSkus).values({shop:shop.id,product:product.id,code,price:i===0 && j<4 ? [230000,120000,200000,230000][j] : 50000,package:'Hộp',grams:500}).returning();
          const [lot]=await tx.insert(inventoryLots).values({sku:sku.id,producer,code:i===0&&j===4?'LO-THU-HOI-A':`LO-${i+1}-${j+1}`,quantity:i===0 && j===3 ? 5 : i===0 && j===5 ? 98 : 100-(Math.floor(200/90)+(i*6+j<200%90?1:0)),receivedQuantity:i===0 && j===3 ? 5 + Math.floor(200/90)+(i*6+j<200%90?1:0) : i===0&&j===4 ? 99 : 100,isolated:i===0&&j===5}).returning();
          const [lotB] = i===0&&j===4 ? await tx.insert(inventoryLots).values({sku:sku.id,producer,code:'LO-THU-HOI-B',quantity:0,receivedQuantity:1}).returning() : [];
          if(j===0) await tx.insert(productCertificates).values({product:product.id,certificate:`[MÔ PHỎNG] OCOP-${i+1}`,stars:3,startsAt:new Date('2025-01-01T00:00:00Z'),expiresAt:new Date('2030-01-01T00:00:00Z')});
          if(i===0&&j===5) await tx.insert(productCertificates).values({product:product.id,certificate:'[MÔ PHỎNG] OCOP HẾT HẠN',stars:3,startsAt:new Date('2025-01-01T00:00:00Z'),expiresAt:new Date('2026-01-01T00:00:00Z')});
          listings.push({shop:shop.id,sku:sku.id,product:product.id,name,code,lot:lot.id,lotB:lotB?.id,producer});
        }
      }
      const at=new Date('2026-01-15T00:00:00Z');
      for(let i=0;i<200;i++) {
        const item=listings[i%listings.length];
        const [batch]=await tx.insert(checkoutBatches).values({owner:i===5?rival.id:buyer.id,key:randomUUID(),request:`đơn mô phỏng ${i+1}`,createdAt:at}).returning();
        const [order]=await tx.insert(checkoutOrders).values({batch:batch.id,shop:item.shop,total:50000,captured:50000,codCapturedAt:at,status:i===95?'allocated':i===5?'shipped':'completed',shippedAt:i===5?at:undefined,deliveredAt:i===5||i===95?undefined:at,completedAt:i===5||i===95?undefined:at,snapshot:{address:'Địa chỉ mô phỏng',province:'46',service:'standard',eta:at.toISOString(),goods:50000,fee:0,commissionBasisPoints:300,method:'cod',lines:[{sku:item.sku,code:item.code,product:item.product,name:item.name,unitPrice:50000,quantity:1,grams:500,remainingHours:0,...((i===5||i===95)?{ocop:{certificate:'[MÔ PHỎNG] OCOP HẾT HẠN',stars:3,expiresAt:'2026-01-01T00:00:00.000Z'}}:{})}]}}).returning();
        if (i===95) await tx.insert(checkoutHolds).values({order:order.id,lot:item.lot,quantity:1});
        else await tx.insert(shippedLots).values({order:order.id,sku:item.sku,lot:i===94 ? item.lotB! : item.lot,producer:item.producer,quantity:1});
      }
    });
    console.log('Đã khôi phục dữ liệu mô phỏng P0.');
  } finally { await close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
