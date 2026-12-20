import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../server/account';
import { publicLot } from '../../../server/inventory-lots';
import '../../tai-khoan/style.css';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lot = await publicLot(database(), id);
  if (!lot) notFound();
  return <main className="account"><h1>Truy xuất lô {lot.code}</h1>
    {lot.isolated && <p role="alert">Lô đang bị cách ly. Không sử dụng sản phẩm thuộc lô này cho đến khi có hướng dẫn từ gian hàng.</p>}
    <h2>{lot.name}</h2><p>Quy cách: {lot.sku}</p><p>Nguồn gốc: {lot.origin}</p>
    {lot.expiresAt && <p>Hết hạn: {lot.expiresAt.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
    <p><Link href={`/truy-xuat/${id}/qr`}>Mở mã QR của lô</Link></p>
    <Link href={`/gian-hang/${lot.shopId}`}>Gian hàng</Link>
  </main>;
}
