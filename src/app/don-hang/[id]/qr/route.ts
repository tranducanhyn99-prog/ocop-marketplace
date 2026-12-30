import { vietQrPayload } from '../../../../server/vietqr';
import QRCode from 'qrcode';
import { database } from '../../../../server/account';
import { getDemoPayment } from '../../../../server/checkout';
import { workspace } from '../../../../server/session';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const ctx = await workspace();
  if (!ctx) return new Response(null,{status:401});
  if (ctx.active.role !== 'Customer') return new Response(null,{status:403});
  const payment = await getDemoPayment(database(),ctx.user.id,(await params).id);
  if (!payment || payment.method !== 'vietqr') return new Response(null,{status:404});
  const svg = await QRCode.toString(vietQrPayload(payment.id, payment.amount),{type:'svg',margin:4});
  return new Response(svg,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'private, no-store'}});
}
