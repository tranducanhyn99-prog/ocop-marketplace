import { connectDb } from '../src/server/db';
import { syncCover } from '../src/server/cover';
import { products, shops } from '../src/server/schema';
import { syncProduct } from '../src/server/sync-product';
import { syncPhoto } from '../src/server/product-images';
import { loadDatabaseEnv } from './database-env';

async function sync() {
  loadDatabaseEnv();
  if (process.env.IMAGE_STORAGE !== 'cloudinary') throw Error();
  const {db,close} = connectDb();
  let failed = 0;
  try {
    const rows = await db.select({id:products.id}).from(products);
    for (const key of ['hills','coffee','dau']) if (!await syncPhoto(key)) failed++;
    for (const {id} of await db.select({id:shops.application}).from(shops)) if (!await syncCover(db,id)) failed++;
    for (const {id} of rows) if (!await syncProduct(db,id)) failed++;
  } finally { await close(); }
  if (failed) throw Error();
  console.log('Đã đồng bộ ảnh mẫu, ảnh bìa và ảnh sản phẩm công khai.');
}
sync().catch(()=>{console.error('Chưa đồng bộ xong. Kiểm tra chế độ, khóa, mạng và DB. Ảnh cục bộ vẫn được giữ.');process.exitCode=1;});
