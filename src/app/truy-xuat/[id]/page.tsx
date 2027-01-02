import {headers} from 'next/headers';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../server/account';
import { scanLot } from '../../../server/trace';
import '../../tai-khoan/style.css';

export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lot = await scanLot(database(), id, !(await headers()).has('next-router-prefetch'));
  if (!lot) notFound();
  return <main className="account trace"><h1>Truy xuất lô {lot.code}</h1>
    <p className="trial-note">Truy xuất thử nghiệm. Thông tin lô và chứng nhận chỉ dùng cho đồ án.</p>
    {lot.isolated && <p role="alert">Lô đang bị cách ly. Không sử dụng sản phẩm thuộc lô này cho đến khi có hướng dẫn từ gian hàng.</p>}
    <h2>{lot.name}</h2><p>Quy cách: {lot.sku}</p><p>Nguồn gốc: {lot.origin}</p>
    <p>{lot.shop} · {lot.pack} · {lot.region}</p>
    {lot.certificate&&<p>OCOP {lot.certificate.stars} sao · Đến {new Date(+lot.certificate.expiry-1).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>}
    {lot.steps.length?<><p>Người sản xuất · {lot.steps[0].alias}</p><p>Ngày sản xuất · {lot.steps[0].made}</p>
    <h2>Hành trình sản phẩm</h2><ol>{lot.steps.map((step,i)=><li key={i}><time>{step.day}</time> · {step.description}</li>)}</ol></>:<p>Chưa có nhật ký được công bố.</p>}
    {lot.expiresAt&&+lot.expiresAt<=new Date().getTime()&&<p role="alert">Lô đã hết hạn sử dụng.</p>}
    {lot.expiresAt && <p>Hết hạn: {lot.expiresAt.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
    <p><Link href={`/truy-xuat/${id}/qr`}>Mở mã QR của lô</Link></p>
    <Link href={`/gian-hang/${lot.shopId}`}>Gian hàng</Link>
  </main>;
}
