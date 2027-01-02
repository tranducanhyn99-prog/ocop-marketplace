import { photoChoices } from './sample-photos';
import { savePhoto } from './product-images';
import {checkPublishing,restricted} from './publishing-policy';
import {requireCategory} from './categories';
import { and, eq, gt,isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { Invalid, requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { hasActiveProductCooperation } from './product-cooperation';
import { enforceDuplicateGate, lockProducer } from './product-duplicates';
import { sanctions,productCertificates,cooperativeRecords, events, productSkus, products, shops, users } from './schema';

export const seasons = ['Đang vào mùa', 'Trái mùa', 'Sắp thu hoạch'] as const;
const line = z.string().trim().min(1).max(500);
const photo = z.enum(photoChoices);
export const content = z.object({ name: line, category: line, tags: z.string().max(250), origin: line,
  storage: line, ingredients: line, process: line, season: z.enum(seasons), photo,
  manufacturer: line.optional(),
  brand: z.string().trim().max(100).optional(),
  transport: z.enum(['ambient', 'cold']).optional(),
  shippingClass: z.enum(['fresh','regular','fragile']).optional(), packingGroup: z.string().trim().max(60).optional(),
  maxDeliveryHours: z.coerce.number().int().min(1).max(720).optional(),
  remainingHours: z.coerce.number().int().min(0).max(8760).optional() });
export type ProductContent = Omit<z.infer<typeof content>, 'photo'> & {photo:string};
const sku = z.object({ code: z.string().trim().regex(/^[a-zA-Z0-9_-]{1,40}$/), price: z.coerce.number().int().positive().max(2_000_000_000),
  package: line, grams: z.coerce.number().int().positive().max(2_000_000), skuPhoto: photo });

export async function saveDraft(db: DB, active: Grant, userId: string, input: Record<string, string>, image?:File, variantImage?:File) {
  const isCooperative = active.role === 'CooperativeManager' && active.scope.kind === 'cooperative';
  requireThat(isCooperative || (active.role === 'Seller' && active.scope.kind === 'shop'), 'Chọn vai trò gian hàng hoặc quản lý HTX.');
  if (!('id' in active.scope)) throw new Invalid();
  const shop = active.scope.id;
  const producer = isCooperative ? input.producer : userId;
  requireThat(z.uuid().safeParse(producer).success, 'producer: Mã Producer không hợp lệ.');
  const draft = content.safeParse(input), variant = sku.safeParse(input);
  if (!draft.success || !variant.success) {
    const error = (!draft.success ? draft.error : !variant.success ? variant.error : undefined)?.issues[0];
    throw new Invalid(`${String(error?.path[0] ?? 'Hồ sơ')}: Kiểm tra giá trị đã nhập.`);
  }
  try {
    return await db.transaction(async (tx) => {
      await checkPublishing(tx,shop);
      await requireCategory(tx,draft.data.category);
      const [owner] = await tx.select({ producer: users.producer }).from(users).where(eq(users.id, producer)).for('update');
      requireThat(owner?.producer, 'Tài khoản chưa bật Producer.');
      if (isCooperative) {
        const [permission] = await tx.select().from(cooperativeRecords).where(and(eq(cooperativeRecords.producer, producer),
          eq(cooperativeRecords.cooperative, shop), eq(cooperativeRecords.kind, 'consent'), eq(cooperativeRecords.status, 'allow')));
        requireThat(permission, 'Producer chưa cho phép HTX nhập hộ.');
      }
      const [row] = await tx.insert(products).values({ shop, producer, draft: {...draft.data, photo: await savePhoto(image) ?? draft.data.photo}, confirmed: !isCooperative }).returning();
      const { skuPhoto, ...fields } = variant.data;
      await tx.insert(productSkus).values({ ...fields, code: fields.code.toUpperCase(), product: row.id, shop, photo: await savePhoto(variantImage) ?? skuPhoto });
      return row.id;
    });
  } catch (error) {
    if (error instanceof Error && (error.cause as { code?: string })?.code === '23505') throw new Invalid('code: Mã SKU đã tồn tại trong gian hàng.');
    throw error;
  }
}

export async function addDraftSku(db: DB, active: Grant, id: string, input: Record<string, string>, variantImage?:File) {
  requireThat((active.role === 'Seller' || active.role === 'CooperativeManager') && 'id' in active.scope && z.uuid().safeParse(id).success);
  const shop = active.scope.id;
  const parsed = sku.safeParse(input);
  if (!parsed.success) throw new Invalid(`${String(parsed.error.issues[0]?.path[0] ?? 'code')}: Kiểm tra thông tin SKU.`);
  const { skuPhoto, ...fields } = parsed.data;
  try {
    await db.transaction(async (tx) => {
      const [product] = await tx.select().from(products).where(and(eq(products.id, id), eq(products.shop, shop), isNull(products.published))).for('update');
      requireThat(product, 'Chỉ thêm biến thể vào bản nháp của gian hàng.');
      if (active.role === 'CooperativeManager') {
        const [consent] = await tx.select().from(cooperativeRecords).where(and(eq(cooperativeRecords.producer, product.producer),
          eq(cooperativeRecords.cooperative, shop), eq(cooperativeRecords.kind, 'consent'), eq(cooperativeRecords.status, 'allow'))).for('update');
        requireThat(consent, 'Producer chưa cho phép HTX nhập hộ.');
        await tx.update(products).set({ confirmed: false }).where(eq(products.id, id));
      }
      await tx.insert(productSkus).values({ ...fields, code: fields.code.toUpperCase(), product: id, shop, photo: await savePhoto(variantImage) ?? skuPhoto });
    });
  } catch (error) {
    if (error instanceof Error && (error.cause as { code?: string })?.code === '23505') throw new Invalid('code: Mã SKU đã tồn tại trong gian hàng.');
    throw error;
  }
}

export async function confirmDraft(db: DB, active: Grant, id: string) {
  requireThat(active.role === 'Producer' && active.scope.kind === 'self' && z.uuid().safeParse(id).success);
  const [row] = await db.update(products).set({ confirmed: true }).where(and(eq(products.id, id),
    eq(products.producer, active.scope.id), eq(products.confirmed, false))).returning();
  requireThat(row, 'Không có bản nháp đang chờ của bạn.');
}

export async function publishDraft(db: DB, active: Grant, actor: string, id: string, appeal?:string) {
  requireThat(canAccess(active, { action: appeal?'marketplace:administer':'moderation:review', target: { kind: 'platform' } }) && z.uuid().safeParse(id).success);
  await db.transaction(async (tx) => {
    const [record] = await tx.select({ producer: products.producer }).from(products).where(eq(products.id, id));
    requireThat(record, 'Không tìm thấy sản phẩm.');
    await lockProducer(tx, record.producer);
    const [candidate] = await tx.select().from(products).where(eq(products.id, id)).for('update');
    requireThat(candidate, 'Không tìm thấy sản phẩm.');
    if(appeal){
      const [decision]=await tx.select().from(sanctions).where(and(eq(sanctions.id,appeal),eq(sanctions.product,id),eq(sanctions.state,'lifted'),eq(sanctions.measure,'reject')));
      requireThat(decision&&candidate.producer!==actor);
    }
    const expected=appeal?'reject':'pending';
    requireThat(candidate.reviewState===expected,'Hồ sơ không còn chờ duyệt.');
    await checkPublishing(tx,candidate.shop);
    requireThat(!(await restricted(tx,candidate.draft)).some(r=>r.kind==='ban'),'Nội dung thuộc danh sách cấm.');
    await requireCategory(tx,candidate.draft.category);
    await enforceDuplicateGate(tx, {...candidate,published:null});
    const [shop] = await tx.select({ owner: shops.owner }).from(shops).where(eq(shops.id, candidate.shop));
    requireThat(shop && (shop.owner === candidate.producer || await hasActiveProductCooperation(tx, id, candidate.producer, candidate.shop)),
      'Cần liên kết sản phẩm còn hiệu lực để HTX đứng bán.');
    const previous=candidate.published;
    if(previous&&(['name','origin','ingredients','manufacturer','process','brand'] as const).some(k=>previous[k]!==candidate.draft[k])){
      await tx.update(productCertificates).set({superseded:true}).where(and(eq(productCertificates.product,id),eq(productCertificates.revoked,false),gt(productCertificates.expiresAt,new Date())));
    }
    const [row] = await tx.update(products).set({ reviewState:"approved",reviewedAt:new Date(),feedback:null,published: sql`${products.draft}` })
      .where(and(eq(products.id, id), eq(products.confirmed, true),eq(products.reviewState,expected))).returning();
    requireThat(row, 'Sản phẩm chưa được xác nhận hoặc đã công bố.');
    await tx.insert(events).values({ actor, role: active.role, target: 'product/' + id, before: 'draft', after: 'published', reason: 'Duyệt sản phẩm địa phương' });
  });
}
