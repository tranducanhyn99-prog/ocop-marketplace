import {journal} from '../../../server/production';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { database } from '../../../server/account';
import { workspace } from '../../../server/session';
import { certificateRequests } from '../../../server/schema';
import { readCaseEvidence } from '../../../server/case-files';
export async function GET(req: Request) {
  const ctx = await workspace(),
    id = new URL(req.url).searchParams.get('id');
  if (!ctx || !id || !z.uuid().safeParse(id).success)
    return new Response(null, { status: 404 });
  const step=new URL(req.url).searchParams.get('kind')==='step';
  const r=step&&['Producer','CooperativeManager'].includes(ctx.active.role)?
    (await journal(database(),ctx.active)).entries.find(x=>x.id===id):
    !step&&ctx.active.role==='Moderator'?(await database().select().from(certificateRequests).where(eq(certificateRequests.id,id)))[0]:undefined;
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
