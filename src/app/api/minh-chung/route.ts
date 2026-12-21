import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '../../../server/account';
import { workspace } from '../../../server/session';
import { certificateRequests } from '../../../server/schema';
import { readCaseEvidence } from '../../../server/case-files';
export async function GET(req: Request) {
  const ctx = await workspace(),
    id = new URL(req.url).searchParams.get('id');
  if (ctx?.active.role !== 'Moderator' || !id || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const [r] = await database().select().from(certificateRequests).where(eq(certificateRequests.id, id));
  const file = r && (await readCaseEvidence(r.fileKey));
  return file
    ? new Response(new Uint8Array(file), {
        headers: {
          'Cache-Control': 'private, no-store',
          'Content-Disposition': 'attachment',
          'Content-Type': 'application/octet-stream',
          'X-Content-Type-Options': 'nosniff',
        },
      })
    : new Response(null, { status: 404 });
}
