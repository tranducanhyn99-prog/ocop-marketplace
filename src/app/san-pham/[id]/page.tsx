import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../server/account';
import { publicProduct } from '../../../server/public-product';
import { AddToCart } from '../../dat-hang/cart';
import { CopyProductLink } from './share';
import '../../tai-khoan/style.css';

export const dynamic = 'force-dynamic';
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await publicProduct(database(), id);
  if (!product) notFound();
  const { content } = product;
  const canonical = process.env.MV_PUBLIC_ORIGIN ? new URL(`/san-pham/${id}`, process.env.MV_PUBLIC_ORIGIN).href : undefined;
  return <main className="account"><Link href="/tim-kiem">Tìm đặc sản</Link><h1>{content.name}</h1>
    {product.ocop && <p>OCOP {product.ocop.stars} sao · hiệu lực đến {new Date(product.ocop.expiresAt.getTime() - 1).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
    <p>{content.category} · {content.season}{content.brand ? ` · ${content.brand}` : ''}</p>
    <p>Nguồn gốc: {content.origin}</p><p>Bảo quản: {content.storage}</p><p>Thành phần: {content.ingredients}</p><p>Quy trình: {content.process}</p>
    <h2>Quy cách</h2><ul>{product.skus.map((sku) => <li key={sku.code}>{sku.package} · {sku.grams} g · {sku.price.toLocaleString('vi-VN')} đ <AddToCart sku={sku.id} name={`${content.name} · ${sku.package}`}/></li>)}</ul>
    <CopyProductLink canonical={canonical}/>
    <p><Link href={`/san-pham/${id}/qr`}>Mã QR trang sản phẩm</Link> · <Link href={`/gian-hang/${product.shop}`}>Gian hàng</Link></p>
  </main>;
}
