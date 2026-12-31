import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '../../../server/account';
import { workspace } from '../../../server/session';
import { products, productSkus } from '../../../server/schema';
import { publicProduct } from '../../../server/public-product';
import { localBytes, uploaded } from '../../../server/product-images';
import { canAccess } from '../../../server/authorization';

export async function GET(request:Request) {
  const query = new URL(request.url).searchParams;
  const id = query.get('id') ?? '', key = query.get('key') ?? '';
  const missing = () => new Response(null,{status:404});
  if (!z.uuid().safeParse(id).success || !uploaded.test(key)) return missing();
  const db = database();
  if (query.has('draft')) {
    const context = await workspace();
    if (!context) return missing();
    const {active:g} = context;
    const [row] = await db.select().from(products).where(eq(products.id,id));
    if (!row || !(
      (g.role==='Seller' && g.scope.kind==='shop' && g.scope.id===row.shop) ||
      (g.role==='CooperativeManager' && g.scope.kind==='cooperative' && g.scope.id===row.shop) ||
      (g.role==='Producer' && g.scope.kind==='self' && context.user.id===row.producer) ||
      (row.confirmed && row.reviewState==='pending' && canAccess(g,{action:'moderation:review',target:{kind:'platform'}}))
    )) return missing();
    if (row.draft.photo !== key && !(await db.select({photo:productSkus.photo}).from(productSkus)
      .where(eq(productSkus.product,id))).some(s=>s.photo===key)) return missing();
  } else {
    const p = await publicProduct(db,id);
    if (!p || (p.content.photo !== key && !p.skus.some(s=>s.photo===key))) return missing();
  }
  const bytes = await localBytes(key);
  return bytes ? new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp',
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}) : missing();
}
