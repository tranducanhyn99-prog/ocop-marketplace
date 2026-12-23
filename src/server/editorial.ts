import { and, asc, desc, eq, inArray, isNotNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { publicProductPredicate } from './catalog-search';
import { validProvince } from './provinces';
import { applications, editorialContent as articles, products, shops, type EditorialContent } from './schema';

export const contentLabels: Record<EditorialContent['kind'], string> = {
  article: 'Bài viết', story: 'Câu chuyện HTX', collection: 'Bộ sưu tập',
  policy: 'Chính sách', faq: 'Câu hỏi thường gặp',
};
const draftSchema = z.object({
  kind: z.enum(['article','story','collection','policy','faq']),
  title: z.string().trim().min(1).max(150),
  body: z.string().trim().min(1).max(8000),
  province: z.string().refine(code => !code || validProvince(code)),
  shop: z.union([z.literal(''),z.uuid()]),
  products: z.array(z.uuid()).max(100).transform(ids => [...new Set(ids)]),
});
const editSchema = z.discriminatedUnion('action', [
  z.object({ action:z.literal('save'), id:z.uuid().optional(), revision:z.uuid().optional(), draft:draftSchema }),
  z.object({ action:z.enum(['approve','publish','hide']), id:z.uuid(), revision:z.uuid() }),
]);

export const editorialAllowed = (grant:Grant) => canAccess(grant,{action:'marketplace:administer',target:{kind:'platform'}});

async function contentReferences(db:DB, shopIds?:string[], productIds?:string[]) {
  const shopName = sql<string>`${applications.profile}->>'name'`;
  const productName = sql<string>`${products.published}->>'name'`;
  const [cooperatives, catalog] = await Promise.all([
    shopIds?.length === 0 ? [] : db.select({id:shops.id,name:shopName}).from(shops)
      .innerJoin(applications,eq(shops.application,applications.id))
      .where(and(eq(applications.state,'approved'),sql`${applications.profile}->>'kind' = 'HTX'`,
        shopIds ? inArray(shops.id,shopIds) : undefined))
      .orderBy(asc(shopName),asc(shops.id)),
    productIds?.length === 0 ? [] : db.select({id:products.id,name:productName}).from(products)
      .innerJoin(shops,eq(products.shop,shops.id)).innerJoin(applications,eq(shops.application,applications.id))
      .where(and(publicProductPredicate(), productIds ? inArray(products.id,productIds) : undefined))
      .orderBy(asc(productName),asc(products.id)),
  ]);
  return {cooperatives,catalog};
}

export async function editorialWorkspace(db:DB,grant:Grant) {
  requireThat(editorialAllowed(grant),'Bạn không có quyền quản trị nội dung.');
  const [entries,references] = await Promise.all([
    db.select().from(articles).orderBy(desc(articles.publishedAt),asc(articles.id)),
    contentReferences(db),
  ]);
  return {entries,...references};
}

export async function editContent(db:DB,grant:Grant,input:unknown) {
  requireThat(editorialAllowed(grant),'Bạn không có quyền quản trị nội dung.');
  const parsed = editSchema.safeParse(input);
  requireThat(parsed.success,'Thông tin nội dung không hợp lệ.');
  const edit = parsed.data;
  if (edit.action === 'save' && !edit.id) {
    const [created] = await db.insert(articles).values({draft:edit.draft}).returning();
    return created;
  }
  const id = edit.id;
  requireThat(id,'Thiếu mã nội dung.');
  return db.transaction(async tx => {
    const [row] = await tx.select().from(articles).where(eq(articles.id,id)).for('update');
    requireThat(row && row.revision === edit.revision,'Nội dung đã thay đổi. Hãy tải lại trang.');
    const revision = crypto.randomUUID();
    switch (edit.action) {
      case 'save': {
        const [saved] = await tx.update(articles).set({draft:edit.draft,approved:false,revision})
          .where(eq(articles.id,id)).returning();
        return saved;
      }
      case 'approve':
      case 'publish': {
        if (edit.action === 'publish') requireThat(row.approved,'Hãy duyệt bản nháp trước khi công bố.');
        const {draft} = row;
        const {cooperatives,catalog} = await contentReferences(tx,draft.shop ? [draft.shop] : [],draft.products);
        requireThat(draft.kind !== 'story' || draft.shop,'Hãy chọn HTX cho câu chuyện.');
        requireThat(!draft.shop || cooperatives.length === 1,'HTX chưa được công bố.');
        requireThat(draft.products.length === catalog.length,'Có sản phẩm chưa đủ điều kiện công bố.');
        const values = edit.action === 'approve' ? {approved:true,revision}
          : {published:draft,publishedAt:new Date(),revision};
        const [saved] = await tx.update(articles).set(values).where(eq(articles.id,id)).returning();
        return saved;
      }
      case 'hide': {
        const [saved] = await tx.update(articles).set({published:null,publishedAt:null,revision})
          .where(eq(articles.id,id)).returning();
        return saved;
      }
    }
  });
}

async function publishedContent(db:DB,id?:string) {
  const rows = await db.select({id:articles.id,content:articles.published}).from(articles)
    .where(and(isNotNull(articles.published),id ? eq(articles.id,id) : undefined))
    .orderBy(desc(articles.publishedAt),asc(articles.id));
  const shopIds = [...new Set(rows.flatMap(row => row.content?.shop ? [row.content.shop] : []))];
  const productIds = [...new Set(rows.flatMap(row => row.content?.products ?? []))];
  const {cooperatives,catalog} = await contentReferences(db,shopIds,productIds);
  const shopById = new Map(cooperatives.map(shop => [shop.id,shop]));
  const productById = new Map(catalog.map(product => [product.id,product]));
  return rows.flatMap(({id,content}) => {
    if (!content) return [];
    const shop = shopById.get(content.shop);
    const linked = content.products.flatMap(id => productById.get(id) ?? []);
    if ((content.shop && !shop) || linked.length !== content.products.length) return [];
    return [{id,content,shop,products:linked}];
  });
}

export const contentList = (db:DB) => publishedContent(db);

export async function contentDetail(db:DB,id:string) {
  if (!z.uuid().safeParse(id).success) return;
  return (await publishedContent(db,id))[0];
}
