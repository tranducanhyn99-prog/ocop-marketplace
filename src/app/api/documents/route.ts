import { readFile } from 'node:fs/promises';
import { viewer } from '../../../server/session';
import { database } from '../../../server/account';
import { documentFor } from '../../../server/seller';
export async function GET(req: Request) {
  const u = await viewer(),
    q = new URL(req.url).searchParams,
    id = Number(q.get('id'));
  const f =
    u &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    id <= 2147483647 &&
    (await documentFor(database(), u.id, id, q.get('kind') || ''));
  const headers = {
    'Cache-Control': 'private, no-store',
    'Content-Disposition': 'attachment',
    'X-Content-Type-Options': 'nosniff',
  };
  if (!f) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(await readFile('.mv-private/files/' + f.key)), {
    headers: { ...headers, 'Content-Type': f.type },
  });
}
