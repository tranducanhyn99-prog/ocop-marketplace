import { type DB } from './account';
import { publicProduct } from './public-product';
import { syncPhoto } from './product-images';

export async function syncProduct(db:DB,id:string) {
  if (process.env.IMAGE_STORAGE !== 'cloudinary') return false;
  const row = await publicProduct(db,id);
  if (!row) return true;
  const keys = new Set([row.content.photo,...row.skus.map(s=>s.photo)]);
  let ok = true;
  for (const key of keys) if (key && !await syncPhoto(key)) ok = false;
  return ok;
}
