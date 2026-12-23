import { workspace } from '../../../server/session';
import { database } from '../../../server/account';
import { dashboard,periodFor } from '../../../server/dashboard';

export async function GET(request:Request) {
  const ctx=await workspace();
  if (!ctx) return new Response(null,{status:401});
  const params=new URL(request.url).searchParams;
  if([...params.keys()].some(key=>!['range','from','to'].includes(key))) return new Response(null,{status:400});
  const period=periodFor(Object.fromEntries(params));
  if(!period) return new Response(null,{status:400});
  const result=await dashboard(database(),ctx.active,period);
  if(!result) return new Response(null,{status:403});
  return Response.json({period,...result},{headers:{'Cache-Control':'private, no-store'}});
}
