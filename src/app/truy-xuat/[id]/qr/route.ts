import QRCode from 'qrcode';
import { database } from '../../../../server/account';
import { publicLot } from '../../../../server/inventory-lots';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!await publicLot(database(), id)) return new Response(null, { status: 404 });
  const target = new URL(`/truy-xuat/${id}`, process.env.MV_PUBLIC_ORIGIN || request.url);
  const svg = await QRCode.toString(target.href, { type: 'svg', margin: 4, errorCorrectionLevel: 'M' });
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store' } });
}
