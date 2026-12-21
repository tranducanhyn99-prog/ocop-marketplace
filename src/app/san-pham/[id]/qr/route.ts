import QRCode from 'qrcode';
import { database } from '../../../../server/account';
import { publicProduct } from '../../../../server/public-product';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!await publicProduct(database(), id)) return new Response(null, { status: 404 });
  const url = new URL(`/san-pham/${id}`, process.env.MV_PUBLIC_ORIGIN || request.url);
  const svg = await QRCode.toString(url.href, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' });
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' } });
}
