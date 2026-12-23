import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { workspace } from '../../../server/session';
import { database } from '../../../server/account';
import { sanctions } from '../../../server/schema';
import { scope } from '../../../server/enforcement';
import { readCaseEvidence } from '../../../server/case-files';
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams,
    id = p.get('id'),
    ctx = await workspace();
  const missing = new Response(null, { status: 404 });
  if (
    !ctx ||
    !['Seller', 'Admin', 'Moderator'].includes(ctx.active.role) ||
    !id ||
    !z.uuid().safeParse(id).success
  )
    return missing;
  const [row] = await database()
    .select()
    .from(sanctions)
    .where(and(eq(sanctions.id, id), scope(ctx)));
  const file = p.has('appeal') ? row?.attachment : row?.file;
  const data = file && (await readCaseEvidence(file.key));
  return data
    ? new Response(new Uint8Array(data), {
        headers: {
          'Content-Type': file.type,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
          'Content-Disposition': 'attachment',
        },
      })
    : missing;
}
