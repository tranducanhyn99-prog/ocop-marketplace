import { eq } from 'drizzle-orm';
import { expect, it } from 'vitest';
import { contentDetail, contentList, editContent } from '../src/server/editorial';
import { applications, products, shops } from '../src/server/schema';
import { buyer, db, email, sample } from './fixture';

const admin = { role: 'Admin', scope: { kind: 'platform' } } as const;
const article = {
  kind: 'article', title: 'Sản vật từ Huế', body: 'Một bài viết về sản vật địa phương.',
  province: '46', shop: '', products: [],
} as const;

it('publishes only the approved snapshot and removes it from the public site when hidden', async () => {
  const owner = await buyer(email());
  const [application] = await db.insert(applications).values({
    owner: owner.id, profile: { ...sample(), province: '46' }, state: 'approved', files: {},
  }).returning();
  const [shop] = await db.insert(shops).values({ owner: owner.id, application: application.id, registration: crypto.randomUUID() }).returning();
  const productContent = {
    name: 'Mật ong Huế', category: 'Thực phẩm chế biến' as const, tags: '', origin: 'Huế', storage: '',
    ingredients: '', process: '', season: 'Đang vào mùa' as const, photo: '' as const,
  };
  const [product] = await db.insert(products).values({ shop: shop.id, producer: owner.id, draft: productContent }).returning();
  const draft = { ...article, shop: shop.id, products: [product.id] };
  await expect(editContent(db,{role:'Customer',scope:{kind:'self',id:owner.id}},{ action:'save', draft })).rejects.toThrow(/quyền/);
  const created = await editContent(db,admin,{ action:'save', draft });
  const id = created.id;
  expect(await contentDetail(db,id)).toBeUndefined();
  await expect(editContent(db,admin,{id,revision:created.revision,action:'publish'})).rejects.toThrow(/duyệt/);
  await expect(editContent(db,admin,{id,revision:created.revision,action:'approve'})).rejects.toThrow(/sản phẩm/);
  await db.update(products).set({published:productContent}).where(eq(products.id,product.id));
  const approved = await editContent(db,admin,{id,revision:created.revision,action:'approve'});
  expect(await contentDetail(db,id)).toBeUndefined();
  const published = await editContent(db,admin,{id,revision:approved.revision,action:'publish'});
  expect(await contentDetail(db,id)).toMatchObject({
    id, content: {title:draft.title,province:'46'}, shop: {id:shop.id}, products:[{id:product.id,name:productContent.name}],
  });

  const changed = await editContent(db,admin,{id,revision:published.revision,action:'save',draft:{...draft,title:'Bản sửa chưa duyệt'}});
  expect((await contentDetail(db,id))?.content.title).toBe(draft.title);
  await expect(editContent(db,admin,{id,revision:published.revision,action:'publish'})).rejects.toThrow(/tải lại/);
  await db.update(products).set({salesPaused:true}).where(eq(products.id,product.id));
  expect(await contentDetail(db,id)).toBeUndefined();
  await db.update(products).set({salesPaused:false}).where(eq(products.id,product.id));
  await editContent(db,admin,{id,revision:changed.revision,action:'hide'});
  expect(await contentDetail(db,id)).toBeUndefined();
  expect((await contentList(db)).some(row=>row.id===id)).toBe(false);
});
