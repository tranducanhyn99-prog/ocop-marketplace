import {it,expect} from 'vitest';
import {db} from './fixture';
import {placed} from './placed';
import {checkoutOrders,checkoutPayments} from '../src/server/schema';
import {eq} from 'drizzle-orm';
import {bestSellers,dashboard, periodFor} from '../src/server/dashboard';

it('groups by delivery in Vietnam time and isolates a seller across a shared payment',async()=>{
  const s=await placed(false,true);
  const order=await s.current();
  const date=new Date('2026-12-31T17:00:00Z');
  await db.update(checkoutOrders).set({deliveredAt:date,status:'delivered'}).where(eq(checkoutOrders.id,s.id));
  await db.insert(checkoutOrders).values({...order,id:crypto.randomUUID(),status:'completed',deliveredAt:date});
  await db.update(checkoutPayments).set({amount:2*order.total}).where(eq(checkoutPayments.id,order.payment!));
  const period=periodFor({range:'today'},date)!;
  expect(period.first).toBe('2027-01-01');
  const seller={role:'Seller',scope:{kind:'shop',id:s.shop.id}} as const;
  const result=await dashboard(db,seller,period);
  expect(result?.current['Tài chính'].GMV).toBe(order.snapshot.goods*2);
  expect((await bestSellers(db,s.shop.id)).find(r=>r.id===order.snapshot.lines[0].product)?.sold).toBe(2);
  expect((await dashboard(db,s.manager,period))?.current['Tài chính']).toBeUndefined();
  expect(result?.previous['Tài chính'].GMV).toBe(0);
  expect((await dashboard(db,{...seller,scope:{kind:'shop',id:crypto.randomUUID()}},period))?.current['Tài chính'].GMV).toBe(0);
  expect(await dashboard(db,{role:'Customer',scope:{kind:'self',id:s.customer.id}},period)).toBeUndefined();
});
