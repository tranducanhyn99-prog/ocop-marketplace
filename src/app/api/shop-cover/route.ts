import { database } from '../../../server/account';
import { publicShop } from '../../../server/cooperative';
import { coverFor } from '../../../server/cover';
import { localBytes, uploaded } from '../../../server/product-images';
import { viewer } from '../../../server/session';

export async function GET(request:Request) {
  const query = new URL(request.url).searchParams;
  const id = query.get('id') ?? '', key = query.get('key') ?? '';
  if (!uploaded.test(key)) return new Response(null,{status:404});
  const allowed = query.has('draft')
    ? await coverFor(database(),Number(id),(await viewer())?.id)
    : (await publicShop(database(),id))?.cover;
  const bytes = allowed===key && await localBytes(key);
  return bytes ? new Response(new Uint8Array(bytes),{headers:{'Content-Type':'image/webp',
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}}) : new Response(null,{status:404});
}
