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
  if (shop?.kind !== 'HTX') notFound();
  return <main className="account storefront"><Link href={`/gian-hang/${shop.id}`}>Gian hàng</Link><h1>{shop.name}</h1>
    {shop.cover && <CatalogPhoto className="public-cover" shop id={shop.id} photo={shop.cover} alt="Ảnh HTX đã duyệt" width={480} height={270} />}
    <h2>Câu chuyện HTX</h2><p>{shop.story || 'Chưa công bố câu chuyện.'}</p>
    <p>Địa phương: {shop.province ?? 'Chưa công bố'}</p><p>Vùng nguyên liệu: {shop.region || 'Chưa công bố'}</p>
    {shop.contact && <p>Liên hệ công khai: {shop.contact}</p>}
    <PublicShopProducts shopId={shop.id} back={`/htx/${shop.id}`}/>
<h2>Uy tín gian hàng</h2><ul>{(await reputation(database(),shop.id)).map(x=><li key={x}>{x}</li>)}</ul><ShopFollow id={shop.id}/></main>;
}
