import {reputation} from '../../../server/ratings';
import {ShopFollow} from '../../social';
import { CatalogPhoto } from '../../catalog-photo';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../server/account';
import { publicShop } from '../../../server/cooperative';
import { PublicShopProducts } from '../../public-shop-products';
import '../../tai-khoan/style.css';

export default async function Page({ params }: { params: Promise<{ id:string }> }) {
  const shop = await publicShop(database(), (await params).id);
  if (!shop) notFound();
  return <main className="account storefront"><h1>{shop.name}</h1>
    {shop.cover && <CatalogPhoto className="public-cover" shop id={shop.id} photo={shop.cover} alt="Ảnh gian hàng đã duyệt" width={480} height={270} />}
    <p>{shop.kind} · {shop.province ?? 'Chưa công bố tỉnh/thành'}</p>
    {shop.isNew && <strong>Gian hàng mới</strong>}
    {shop.kind === 'HTX' && <Link href={`/htx/${shop.id}`}>Câu chuyện HTX</Link>}
    {shop.contact && <p>Liên hệ công khai: {shop.contact}</p>}
    <PublicShopProducts shopId={shop.id} back={`/gian-hang/${shop.id}`}/>
<h2>Uy tín gian hàng</h2><ul>{(await reputation(database(),shop.id)).map(x=><li key={x}>{x}</li>)}</ul><ShopFollow id={shop.id}/></main>;
}
