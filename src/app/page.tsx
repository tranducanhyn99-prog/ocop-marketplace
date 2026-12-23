import Link from 'next/link';
import { bestSellers } from '../server/dashboard';
import Market from '../market/Market';
import { database } from '../server/account';
import { searchCatalog } from '../server/catalog-search';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const top=await bestSellers(database()).catch(()=>[]);
  const [seasonal, ocop] = await Promise.all([
    searchCatalog(database(), 'product', '', 1, { season: 'Đang vào mùa' }),
    searchCatalog(database(), 'product', '', 1, { stars: 3 }),
  ]).catch(() => [null, null]);
  return <><Market/><section className="wrap" aria-label="Khám phá danh mục đã công bố">
    {top.length>0 && <article><h2>Sản phẩm bán chạy</h2><ol>{top.map(item=>
      <li key={item.id}><Link href={'/san-pham/'+item.id}>{item.name}</Link></li>)}</ol></article>}
    <h2>Khám phá danh mục đã công bố</h2>
    {([{ name:'Đang vào mùa', data: seasonal, href:'/tim-kiem?season=' + encodeURIComponent('Đang vào mùa') },
      { name:'OCOP 3 sao còn hiệu lực', data: ocop, href:'/tim-kiem?stars=3' }]).map(({ name, data, href }) => data?.items.length ? <article key={name}>
      <h3>{name}</h3><ul>{data.items.slice(0,4).map((item) => <li key={item.id}><Link href={`/san-pham/${item.id}`}>{item.name}</Link></li>)}</ul><Link href={href}>Xem thêm</Link>
    </article> : null)}
    <p><Link href="/bo-suu-tap">Bộ sưu tập theo mùa và vùng miền</Link> · <Link href="/tim-kiem?group=cooperative">Khám phá HTX</Link></p>
  </section></>;
}
