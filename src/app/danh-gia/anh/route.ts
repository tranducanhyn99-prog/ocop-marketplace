import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '../../../server/account';
import { workspace } from '../../../server/session';
import { ratings } from '../../../server/schema';
import { readCaseEvidence } from '../../../server/case-files';
export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const id = p.get('id'),
    i = Number(p.get('i'));
  const missing = new Response(null, { status: 404 });
  if (!id || !z.uuid().safeParse(id).success || !Number.isInteger(i)) return missing;
  const [row] = await database().select().from(ratings).where(eq(ratings.id, id));
  if (!row || row.hidden || (!row.photosApproved && (await workspace())?.active.role !== 'Moderator'))
    return missing;
  const file = row.images[i];
  const data = file && (await readCaseEvidence(file.key));
  return data
    ? new Response(new Uint8Array(data), {
        headers: {
          'Content-Type': file.type,
          'Cache-Control': 'private, no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    : missing;
}
