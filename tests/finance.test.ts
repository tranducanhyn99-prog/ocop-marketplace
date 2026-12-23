import {expect,it} from 'vitest';
import {eq} from 'drizzle-orm';
import {buyer,db,email} from './fixture';
import {applications,checkoutBatches,checkoutOrders,cooperativeRecords,inventoryLots,orderCases,products,productSkus,refunds,settlementItems,settlementPayouts,settlementPeriods,shippedLots,shops} from '../src/server/schema';
import { pdf, xlsx } from '../src/server/report-files';
import { readReport, reportPeriod } from '../src/server/reports';
import {closeSettlement,contributions,orderFinance} from '../src/server/finance';

const date = (day:number) => new Date(Date.UTC(2026,0,day));
async function example() {
  const [owner,memberA,memberB,customer] = await Promise.all(Array.from({length:4},() => buyer(email())));
  const [app] = await db.insert(applications).values({owner:owner.id,state:'approved',profile:{kind:'HTX'},files:{}}).returning();
  const [shop] = await db.insert(shops).values({owner:owner.id,application:app.id,registration:crypto.randomUUID()}).returning();
  const content = {name:'Mật ong mẫu',category:'Thực phẩm chế biến' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
  const [product] = await db.insert(products).values({shop:shop.id,producer:memberA.id,draft:content,published:content}).returning();
  const [sku] = await db.insert(productSkus).values({product:product.id,shop:shop.id,code:'SKU',grams:50,package:'Hộp',price:50000}).returning();
  const [batch] = await db.insert(checkoutBatches).values({owner:customer.id,key:crypto.randomUUID(),request:'fixture'}).returning();
  const [order] = await db.insert(checkoutOrders).values({batch:batch.id,shop:shop.id,total:530000,captured:530000,codCapturedAt:date(1),status:'completed',deliveredAt:date(1),completedAt:date(2),
    snapshot:{address:'mẫu',province:'46',service:'standard',eta:date(1).toISOString(),goods:500000,fee:30000,commissionBasisPoints:300,method:'cod',lines:[{sku:sku.id,code:sku.code,product:product.id,name:content.name,unitPrice:50000,quantity:10,grams:50,remainingHours:0}]}}).returning();
  const [a,b] = await db.insert(inventoryLots).values([{sku:sku.id,code:'LO-A',receivedAt:date(0),quantity:0,producer:memberA.id},{sku:sku.id,code:'LO-B',receivedAt:date(0),quantity:0,producer:memberB.id}]).returning();
  await db.insert(shippedLots).values([{order:order.id,sku:sku.id,lot:a.id,producer:memberA.id,quantity:6},{order:order.id,sku:sku.id,lot:b.id,producer:memberB.id,quantity:4}]);
  return {order,shop,sku,a,b,memberA,memberB};
}
async function partial(s:Awaited<ReturnType<typeof example>>, known:boolean, completedAt=date(8)) {
  const [entry] = await db.insert(orderCases).values({order:s.order.id,sku:s.sku.id,lot:known ? s.b.id : null,quantity:2,kind:'return',status:'approved',reason:'Mẫu'}).returning();
  const [refund] = await db.insert(refunds).values({order:s.order.id,key:`case:${entry.id}`,case:entry.id,method:'cod',goods:100000,shipping:0,reason:'Mẫu',status:'completed',completedAt}).returning();
  return refund;
}

it('settles 485,000 once, posts a later -97,000 adjustment and carries it without a negative payment',async () => {
  const s = await example();
  const blocked = await example();
  await db.insert(orderCases).values({order:blocked.order.id,sku:blocked.sku.id,quantity:1,kind:'return',status:'support',reason:'Mẫu chờ giải quyết'});
  const used = (await db.select({cutoff:settlementPeriods.cutoff}).from(settlementPeriods)).map(r => r.cutoff).sort();
  let first = 5;
  while (used.length && date(first).toISOString().slice(0,10) <= used.at(-1)!) first += 7;
  await Promise.all([closeSettlement(db,date(first)),closeSettlement(db,date(first))]);
  expect(await db.select().from(settlementPayouts).where(eq(settlementPayouts.shop,blocked.shop.id))).toEqual([]);
  expect((await orderFinance(db,blocked.shop.id))[0].readiness).toBe('Tạm giữ hậu mãi');
  const pending = await partial(s,true,date(first+1));
  const [row] = await orderFinance(db,s.shop.id);
  expect(row).toMatchObject({sold:400000,commission:12000,net:388000});
  await closeSettlement(db,date(first+7));
  await closeSettlement(db,date(first+14));
  expect((await db.select().from(settlementPayouts).where(eq(settlementPayouts.shop,s.shop.id))).sort((a,b) => a.cutoff.localeCompare(b.cutoff)))
    .toMatchObject([{cutoff:date(first).toISOString().slice(0,10),paid:485000,carry:0},{cutoff:date(first+7).toISOString().slice(0,10),paid:0,carry:-97000},{cutoff:date(first+14).toISOString().slice(0,10),paid:0,carry:-97000}]);
  const lines = await db.select().from(settlementItems).where(eq(settlementItems.shop,s.shop.id));
  expect(lines.find(l => l.refund === pending.id)).toMatchObject({net:-97000,original:lines.find(l => !l.refund)!.id});
  const day=(n:number)=>date(n).toISOString().slice(0,10);
  const seller={role:'Seller',scope:{kind:'shop',id:s.shop.id}} as const;
  const history=await readReport(db,seller,'settlement',reportPeriod(day(first),day(first+14))!);
  expect(history?.rows).toContainEqual([day(first),'Tổng kỳ','—','—','—',485000,485000,0]);
  expect(history?.rows).toContainEqual([day(first+7),'Tổng kỳ','—','—','—',-97000,0,-97000]);
  expect((await xlsx(history!)).subarray(0,2).toString()).toBe('PK');
  expect((await pdf(history!)).subarray(0,5).toString()).toBe('%PDF-');
});

it('reports two producers without doubling gross or modifying the shipped-lot record', async () => {
  for (const known of [true,false]) {
    const s = await example();
    const [membership] = await db.insert(cooperativeRecords).values({
      cooperative: s.shop.id, producer: s.memberB.id, kind: 'membership', status: 'active', sender: 'producer',
    }).returning();
    await partial(s,known);
    const rows = await contributions(db,s.shop.id,date(1),date(12));
    expect(rows.find(row => row.producer === s.memberA.id)).toMatchObject(known ? {shipped:6,returned:0,net:300000} : {shipped:6,returned:1,net:240000});
    expect(rows.find(row => row.producer === s.memberB.id)).toMatchObject(known ? {shipped:4,returned:2,net:100000} : {shipped:4,returned:1,net:160000});
    expect(rows.some(row => row.accounting)).toBe(!known);
    expect(await contributions(db,s.shop.id,date(1),date(12))).toEqual(rows);
    const period=reportPeriod('2026-01-01','2026-01-12')!;
    const financial=await readReport(db,{role:'FinanceStaff',scope:{kind:'shop',id:s.shop.id}},'members',period);
    expect(financial?.headers).toContain('Tiền hàng ròng');
    const quantities=await readReport(db,{role:'CooperativeManager',scope:{kind:'cooperative',id:s.shop.id}},'members',period);
    expect(quantities?.headers).not.toContain('Tiền hàng ròng');
    expect(quantities?.rows).toHaveLength(2);
    expect(quantities?.rows).toEqual(expect.arrayContaining([
      [s.memberA.id, 'Mật ong mẫu', 0, 6, known ? 0 : 1, known ? 'Theo lô' : 'Phân bổ kế toán'],
      [s.memberB.id, 'Mật ong mẫu', 0, 4, known ? 2 : 1, known ? 'Theo lô' : 'Phân bổ kế toán'],
    ]));
    expect(financial?.rows.reduce((sum, row) => sum + Number(row[8]), 0)).toBe(400000);

    const beforeReturn = await readReport(db, {role:'CooperativeManager',scope:{kind:'cooperative',id:s.shop.id}},
      'members', reportPeriod('2026-01-01','2026-01-07')!);
    expect(beforeReturn?.rows.map(row => row[4])).toEqual([0, 0]);

    await db.update(cooperativeRecords).set({status:'ended'}).where(eq(cooperativeRecords.id,membership.id));
    expect(await contributions(db,s.shop.id,date(1),date(12))).toEqual(rows);
    const shipped = await db.select().from(shippedLots).where(eq(shippedLots.order,s.order.id));
    expect(shipped).toHaveLength(2);
    expect(shipped).toEqual(expect.arrayContaining([
      expect.objectContaining({lot:s.a.id,producer:s.memberA.id,quantity:6}),
      expect.objectContaining({lot:s.b.id,producer:s.memberB.id,quantity:4}),
    ]));
    expect(await readReport(db,{role:'WarehouseStaff',scope:{kind:'shop',id:s.shop.id}},'members',period)).toBeUndefined();
    const amounts=await readReport(db,{role:'FinanceStaff',scope:{kind:'shop',id:s.shop.id}},'revenue',period);
    expect(amounts?.rows[0]).toContain(12000);
    if (known) {
      expect((await xlsx(financial!)).subarray(0,4)).toEqual(Buffer.from([80,75,3,4]));
      expect((await pdf(amounts!)).subarray(0,5).toString()).toBe('%PDF-');
    }
  }
});
