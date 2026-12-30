import { test, expect } from 'vitest';
import { readFile, unlink } from 'node:fs/promises';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { apply } from '../src/server/seller';
import { coverFor } from '../src/server/cover';
import { applications, shops } from '../src/server/schema';
import { eq } from 'drizzle-orm';
import { publicShop } from '../src/server/cooperative';

test('shop covers are isolated from private documents and other shops',async()=>{
  const a = await item(), b = await item();
  const data = new FormData();
  data.set('cover', new File([new Uint8Array(await readFile('public/market/dau.webp'))],'fruit.webp'));
  const row = await apply(db,a.owner.id,{name:'HTX thử'},false,data);
  const key = row.profile.publicPhoto;
  expect(key).toMatch(/^img-/);
  try {
    expect(await coverFor(db,row.id)).toBeUndefined();
    expect(await coverFor(db,row.id,b.owner.id)).toBeUndefined();
    expect(await coverFor(db,row.id,a.owner.id)).toBe(key);
    const forged = await apply(db,b.owner.id,{publicPhoto:key},false);
    expect(forged.profile.publicPhoto).not.toBe(key);
    await db.update(applications).set({state:'approved'}).where(eq(applications.id,row.id));
    await db.update(shops).set({application:row.id}).where(eq(shops.id,a.shop.id));
    expect((await publicShop(db,a.shop.id))?.cover).toBe(key);
    expect((await publicShop(db,b.shop.id))?.cover).toBeUndefined();
  } finally {await unlink('.mv-private/product-images/'+key+'.webp');}
});
