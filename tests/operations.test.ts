import { expect, it } from 'vitest';
import { buyer, db, email } from './fixture';
import { settings, saveSettings } from '../src/server/settings';
import { placed } from './placed';
import { inbox, markRead } from '../src/server/operations';

it('isolates customer notices and marks the same alert once', async () => {
  const s = await placed();
  const grant = {role:'Customer',scope:{kind:'self',id:s.customer.id}} as const;
  const [notice] = await inbox(db,grant,s.customer.id);
  expect(notice.key).toContain(s.id);
  await Promise.all([1,2].map(() => markRead(db,grant,s.customer.id,notice.key)));
  expect(await inbox(db,grant,s.customer.id)).toMatchObject([{read:true}]);
  const stranger = await buyer(email());
  expect(await inbox(db,{...grant,scope:{kind:'self',id:stranger.id}},stranger.id)).toEqual([]);
});

it('applies a validated checkout policy only to new quotes and audits the actor', async () => {
  const s = await placed();
  const actor = await buyer(email(),'SuperAdmin');
  const grant = {role:'SuperAdmin',scope:{kind:'platform'}} as const;
  const {checkoutPreview} = await import('../src/server/checkout');
  const {customerAddresses} = await import('../src/server/schema');
  const {eq} = await import('drizzle-orm');
  const [address] = await db.select().from(customerAddresses).where(eq(customerAddresses.owner,s.customer.id));
  const input = {address:address.id,province:'46',service:'standard' as const,lines:[{sku:s.sku.id,quantity:1}]};
  const rules = await settings(db);
  await expect(saveSettings(db,{...grant,role:'Moderator'},actor.id,rules,'Kiểm tra quyền')).rejects.toThrow();
  await expect(saveSettings(db,grant,actor.id,{...rules,hold:0},'Giá trị sai')).rejects.toThrow();
  await expect(db.transaction(async tx=>{
    await saveSettings(tx,grant,actor.id,{...rules,extraFee:2300},'Thử phụ phí');
    expect((await checkoutPreview(tx,s.customer.id,input)).groups[0].fee).toBe(2300);
    expect((await s.current()).snapshot.fee).toBe(0);
    tx.rollback();
  })).rejects.toThrow(/Rollback/);
});

it('shows a single OCOP escalation to support and keeps admin holds private',async()=>{
  const {checkoutOrders}=await import('../src/server/schema');
  const {eq}=await import('drizzle-orm');
  const staff=await buyer(email(),'SupportStaff');
  const grant={role:'SupportStaff',scope:{kind:'platform'}} as const;
  const s=await placed();
  const alerts=async()=>(await inbox(db,grant,staff.id)).filter(n=>n.topic==='OCOP' && n.message.includes(s.id));
  await db.update(checkoutOrders).set({ocopStage:'support'}).where(eq(checkoutOrders.id,s.id));
  const first=await alerts();
  expect(first).toHaveLength(1);
  await markRead(db,grant,staff.id,first[0].key);
  expect(await alerts()).toMatchObject([{read:true}]);
  await db.update(checkoutOrders).set({ocopStage:'admin'}).where(eq(checkoutOrders.id,s.id));
  expect(await alerts()).toHaveLength(0);
});

it('scopes open returns to the active order staff for each shop until handoff',async()=>{
  const {dispatch}=await import('../src/server/dispatch');
  const {openCase,sellerCaseResponse}=await import('../src/server/after-sales');
  const {invitations}=await import('../src/server/schema');
  const support=await buyer(email(),'SupportStaff');
  const grant={role:'SupportStaff',scope:{kind:'platform'}} as const;
  const cases:{s:Awaited<ReturnType<typeof placed>>;staff:{id:string};entry:{id:string}}[]=[];
  for(const s of [await placed(),await placed()]){
    const staff=await buyer(email());
    await db.insert(invitations).values({shop:s.shop.id,member:staff.id,role:'OrderStaff',status:'active'});
    for(const a of ['confirm','ship','deliver']) await dispatch(db,s.shop.id,s.id,a,a);
    const entry=await openCase(db,s.customer.id,s.id,s.sku.id,1,'Lỗi',false);
    cases.push({s,staff,entry});
  }
  const [a,b]=cases;
  const all=await inbox(db,grant,support.id);
  const alerts=all.filter(n=>n.team==='CSKH' && cases.some(c=>n.message.includes(c.s.id)));
  expect(alerts).toHaveLength(2);
  for(const {staff,s} of cases){
    const matches=alerts.filter(n=>n.people.some(p=>p.id===staff.id));
    expect(matches).toHaveLength(1);
    expect(matches[0].message).toContain(s.id);
  }
  const own=await inbox(db,{role:'OrderStaff',scope:{kind:'shop',id:a.s.shop.id}},a.staff.id);
  expect(JSON.stringify(own)).not.toContain(b.staff.id);
  await sellerCaseResponse(db,a.s.shop.id,a.entry.id,'Chuyển xử lý');
  expect((await inbox(db,grant,support.id)).find(n=>n.message.includes(a.s.id))?.people).toEqual([]);
});
