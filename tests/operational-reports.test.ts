import {expect,it} from 'vitest';
import {db} from './fixture';
import {placed} from './placed';
import {dispatch} from '../src/server/dispatch';
import {readReport,reportPermissions,reportPeriod} from '../src/server/reports';

it('exports eight operational reports with scoped access and cumulative delivery counts',async()=>{
  const s=await placed(true,false,3);
  const send=(action:string,actual?:Record<string,number>)=>dispatch(db,s.shop.id,s.id,action,action,s.at(1),undefined,actual);
  await send('confirm');
  await send('ship');
  await send('short',{[s.sku.id]:2});
  await send('failed');
  await send('failed');
  const admin={role:'Admin',scope:{kind:'platform'}} as const;
  const seller={role:'Seller',scope:{kind:'shop',id:s.shop.id}} as const;
  const period=reportPeriod(undefined,undefined,s.at(1))!;
  const report=await readReport(db,seller,'shipping',period);
  expect(report?.rows.find(row=>row[0]===s.id)?.slice(2,5)).toEqual([3,2,1]);
  expect(await readReport(db,seller,'audit',period)).toBeUndefined();
  expect(await readReport(db,{...seller,scope:{kind:'shop',id:crypto.randomUUID()}},'shipping',period))
    .toMatchObject({rows:[]});
  for(const kind of ['overview','orders','ocop','regions','trace','shipping','violations','audit'] as const) {
    expect(reportPermissions(admin).kinds).toContain(kind);
    const result=await readReport(db,admin,kind,period);
    expect(result?.headers.length).toBeGreaterThan(1);
    expect(result?.rows.every(r=>r.length===result.headers.length)).toBe(true);
  }
});

it('ties OCOP, seller location, recall, moderation and audit to their records',async()=>{
  const {events,productCertificates,sanctions,orderCases}=await import('../src/server/schema');
  const s=await placed();
  const admin={role:'Admin',scope:{kind:'platform'}} as const;
  const cert='OCOP-'+crypto.randomUUID();
  await db.insert(productCertificates).values({product:s.product.id,certificate:cert,stars:4,startsAt:s.at(-24),expiresAt:s.at(120)});
  await db.insert(sanctions).values({shop:s.shop.id,product:s.product.id,severity:'high',measure:'hide',reason:'Kiểm tra',evidence:'Mẫu'});
  await db.insert(events).values({actor:s.owner.id,role:'Moderator',target:s.product.id,before:'draft',after:'published',reason:'Đối chiếu'});
  await db.insert(orderCases).values({order:s.id,sku:s.sku.id,lot:s.lot.id,quantity:2,kind:'recall',status:'support',reason:'Thu hồi'});
  const p=reportPeriod()!;
  const rows=async(kind:Parameters<typeof readReport>[2])=>(await readReport(db,admin,kind,p))!.rows;
  expect((await rows('ocop')).find(r=>r[1]===cert)?.[2]).toBe(4);
  expect((await rows('regions')).find(r=>r[0]==='Huế')?.[1]).toBeGreaterThan(0);
  expect((await rows('trace')).find(r=>r[4]===s.id)?.[5]).toBe(2);
  expect((await rows('violations')).find(r=>r[0]===s.shop.id)?.[4]).toBe('hide');
  expect((await rows('audit')).find(r=>r[3]===s.product.id)?.[6]).toBe('Đối chiếu');
  const orders=await readReport(db,s.seller,'orders',p);
  expect(orders?.rows.find(r=>r[1]==='Đơn mới')?.[2]).toBe(1);
  expect((await rows('overview')).some(r=>r[1]==='GMV')).toBe(true);
});
