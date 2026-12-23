import { database } from '../../../../server/account';
import { findCase } from '../../../../server/after-sales';
import { canAccess } from '../../../../server/authorization';
import { readCaseEvidence } from '../../../../server/case-files';
import { workspace } from '../../../../server/session';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const ctx = await workspace();
  if (!ctx) return new Response(null,{status:401});
  const row = await findCase(database(),(await params).id);
  const evidence = row?.entry.evidence;
  if (!row || !evidence || !(canAccess(ctx.active,{action:'complaint:own',target:{kind:'self',id:row.owner}}) || canAccess(ctx.active,{action:'orders:fulfill',target:{kind:'shop',id:row.shop}}) ||
    canAccess(ctx.active,{action:'support:resolve',target:{kind:'platform'}}) || canAccess(ctx.active,{action:'dispute:arbitrate',target:{kind:'platform'}}))) return new Response(null,{status:404});
  const content = await readCaseEvidence(evidence.key);
  if (!content) return new Response(null,{status:404});
  return new Response(new Uint8Array(content),{headers:{'Content-Type':evidence.type,'Content-Disposition':'attachment','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
