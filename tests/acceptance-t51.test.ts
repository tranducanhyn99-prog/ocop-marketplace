import {it,expect} from 'vitest';
import {db} from './fixture';
import {placed} from './placed';
import {orderTick,dispatch,timeline} from '../src/server/dispatch';
import {confirmReceived} from '../src/server/after-sales';

it('T51 independent reminders, immediate receipt and incomplete order',async()=>{
  const [a,b,c]=await Promise.all([placed(),placed(),placed()]);
  for(const s of [a,b,c]){
    for(const action of ['confirm','ship']) await dispatch(db,s.shop.id,s.id,action,action,s.at(1));
    if(s===c) await dispatch(db,s.shop.id,s.id,'short','short',s.at(1),undefined,{[s.sku.id]:1});
    else await dispatch(db,s.shop.id,s.id,'deliver','deliver',s.at(1));
  }
  await confirmReceived(db,a.customer.id,a.id,a.at(1));
  expect((await a.current()).status).toBe('completed');
  const reminders=async()=> (await timeline(db,b.id)).filter(x=>x.kind==='received');
  await orderTick(db,b.id,b.at(24));
  expect(await reminders()).toHaveLength(0);
  await Promise.all([1,2].map(()=>orderTick(db,b.id,b.at(25))));
  expect(await reminders()).toHaveLength(1);
  await orderTick(db,c.id,c.at(74));
  expect((await c.current()).status).not.toBe('completed');
  expect((await b.current()).status).toBe('delivered');
});
