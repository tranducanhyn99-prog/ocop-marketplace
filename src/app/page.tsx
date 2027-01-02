import { catalogOffers, OfferPhoto } from './catalog-offers';
import { productHref } from './catalog-navigation';
import Link from 'next/link';
import Image from 'next/image';
import { bestSellers } from '../server/dashboard';
import { database } from '../server/account';
import { searchCatalog } from '../server/catalog-search';
import { contentList } from '../server/editorial';
import { provinces } from '../server/provinces';
import './home.css';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const db = database();
  const [top, seasonal, ocop, entries] = await Promise.all([
    bestSellers(db),
    searchCatalog(db, 'product', '', 1, { season: 'Đang vào mùa' }),
    searchCatalog(db, 'product', '', 1, { stars: 3 }),
    contentList(db),
  ]);
  const offers = await catalogOffers(db, [...top, ...seasonal.items.slice(0,4), ...ocop.items.slice(0,4)].map(item => item.id));
  function productRow(item: {id:string; name:string}) {
    const offer = offers.get(item.id);
    return <li key={item.id}>
      <OfferPhoto offer={offer} />
      <div><Link href={productHref(item.id, '/')}>{item.name}</Link>
        {offer && <small>{offer.shop} · {offer.price.toLocaleString('vi-VN')} đ</small>}
      </div>
    </li>;
  }
  const articles = entries.filter(({ content }) => ['article', 'story', 'collection'].includes(content.kind)).slice(0, 4);
  return <div className="home-page">
    <header className="home-header"><Link className="home-brand" href="/"><Image src="/market/logo.svg" alt="" width={43} height={40} /> Miền Việt</Link>
      <form action="/tim-kiem" className="home-search"><label htmlFor="home-query">Tìm đặc sản</label><input id="home-query" name="q" placeholder="Tìm đặc sản địa phương…" /><select name="destination" aria-label="Giao được đến"><option value="">Mọi nơi</option>{Object.entries(provinces).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select><button>Tìm kiếm</button></form>
      <nav aria-label="Tài khoản và giỏ hàng"><Link href="/dia-chi">Địa chỉ</Link><Link href="/dat-hang">Giỏ hàng</Link><Link href="/tai-khoan">Tài khoản</Link></nav>
    </header>
    <nav className="home-nav" aria-label="Khám phá"><Link href="/tim-kiem">Danh mục</Link><Link href="/tim-kiem?stars=all">OCOP</Link><Link href="/bo-suu-tap">Bộ sưu tập</Link><Link href="/tim-kiem?group=cooperative">Hợp tác xã</Link></nav>
    <main className="home-main"><section className="home-hero"><Image src="/market/hills.webp" alt="" fill unoptimized loading="eager" fetchPriority="high" /><h1>Tinh hoa địa phương,<br /> kết nối mọi miền</h1><p>Khám phá đặc sản theo mùa và sản phẩm OCOP từ các hợp tác xã và người sản xuất.</p><Link href="/tim-kiem">Khám phá ngay →</Link></section>
      <section aria-label="Khám phá danh mục đã công bố"><h2>Khám phá đặc sản</h2><div className="home-grid">
        {top.length > 0 && <article><h3>Sản phẩm bán chạy</h3><ol>{top.map(productRow)}</ol></article>}
        {([{ name: 'Đang vào mùa', data: seasonal, href: '/tim-kiem?season=' + encodeURIComponent('Đang vào mùa') }, { name: 'OCOP 3 sao còn hiệu lực', data: ocop, href: '/tim-kiem?stars=3' }]).map(({ name, data, href }) => data.items.length ? <article key={name}><h3>{name}</h3><ul>{data.items.slice(0, 4).map(productRow)}</ul><Link href={href}>Xem thêm</Link></article> : null)}
        <article><h3>Vùng miền và hợp tác xã</h3><p>Gặp gỡ người làm nên đặc sản từng địa phương.</p><Link href="/bo-suu-tap">Bộ sưu tập theo mùa và vùng miền</Link> · <Link href="/tim-kiem?group=cooperative">Khám phá HTX</Link></article>
      </div></section>
      {articles.length > 0 && <section aria-label="Bài viết"><h2>Câu chuyện và bài viết</h2><div className="home-grid">{articles.map(({ id, content }) => <article key={id}><h3><Link href={'/bo-suu-tap/' + id}>{content.title}</Link></h3></article>)}</div></section>}
    </main><footer className="home-footer">Miền Việt · Đồ án môn học. Dữ liệu, chứng nhận và đơn hàng giả lập. Ảnh chỉ mang tính minh họa. <Link href="/bo-suu-tap">Hỗ trợ và câu hỏi thường gặp</Link><Link href="/lien-he">Liên hệ mô phỏng</Link></footer><nav className="home-bottom" aria-label="Điều hướng điện thoại"><Link href="/">Trang chủ</Link><Link href="/tim-kiem">Khám phá</Link><Link href="/dat-hang">Giỏ hàng</Link><Link href="/thong-bao">Thông báo</Link><Link href="/tai-khoan">Tài khoản</Link></nav>
  </div>;
}
