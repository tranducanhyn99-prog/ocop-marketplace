import { isIP } from 'node:net';
import { database } from '../../../../../../server/account';
import { getVnpaySandboxPayment } from '../../../../../../server/checkout';
import { workspace } from '../../../../../../server/session';
import { vnpaySandboxConfig, vnpaySandboxUrl } from '../../../../../../server/vnpay-sandbox';

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  const headers = {'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'};
  const config = vnpaySandboxConfig();
  if (!config) return new Response(null,{status:404,headers});
  const ctx = await workspace();
  if (!ctx) return new Response(null,{status:401,headers});
  if (ctx.active.role !== 'Customer') return new Response(null,{status:403,headers});
  const payment = await getVnpaySandboxPayment(database(),ctx.user.id,(await params).id);
  if (!payment) return new Response(null,{status:404,headers});
  // The deploying reverse proxy must overwrite X-Forwarded-For with the client address.
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  if (!ip || !isIP(ip)) return new Response('Thiếu địa chỉ IP của người mua.',{status:400,headers});
  return new Response(null,{status:303,headers:{...headers,Location:vnpaySandboxUrl(config,payment,ip)}});
}
