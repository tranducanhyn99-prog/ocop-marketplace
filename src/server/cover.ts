import { eq } from 'drizzle-orm';
import { type DB } from './account';
import { applications, shops, users } from './schema';
import { publicShop } from './cooperative';
import { syncPhoto, uploaded } from './product-images';

export async function coverFor(db:DB,id:number,user?:string) {
  if (!user || !Number.isSafeInteger(id) || id<1 || id>2147483647) return;
  const [a] = await db.select().from(applications).where(eq(applications.id,id));
  if (!a || !uploaded.test(a.profile.publicPhoto)) return;
  if (user===a.owner) return a.profile.publicPhoto;
  const [u]=await db.select({role:users.platform}).from(users).where(eq(users.id,user));
  if ((a.state==='pending' && u?.role==='Moderator') || (a.state==='appeal' && u?.role==='Admin'))
    return a.profile.publicPhoto;
}

export async function syncCover(db:DB,id:number) {
  const [shop]=await db.select({id:shops.id}).from(shops).where(eq(shops.application,id));
  const key=shop && (await publicShop(db,shop.id))?.cover;
  return !key || syncPhoto(key);
}
