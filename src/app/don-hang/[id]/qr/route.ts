import QRCode from 'qrcode';
import { database } from '../../../../server/account';
import { getDemoPayment } from '../../../../server/checkout';
import { viewer } from '../../../../server/session';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const user = await viewer();
  if (!user) return new Response(null,{status:401});
  const payment = await getDemoPayment(database(),user.id,(await params).id);
  if (!payment || payment.method !== 'vietqr') return new Response(null,{status:404});
  const svg = await QRCode.toString(`MIENVIET_DEMO|${payment.id}|${payment.amount}|VND`,{type:'svg',margin:4});
  return new Response(svg,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'private, no-store'}});
}
