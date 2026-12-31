import { asc, eq, inArray, sql } from 'drizzle-orm';
import { applications, productSkus, shops } from '../../server/schema';
import Link from 'next/link';
import { database } from '../../server/account';
import { searchCatalog } from '../../server/catalog-search';
import { contentLabels, contentList } from '../../server/editorial';
import '../tai-khoan/style.css';

export const dynamic = 'force-dynamic';

const collections = [
  { name: 'Đặc sản đang vào mùa', summary: 'Khám phá những sản vật được nhà sản xuất công bố đang vào mùa.', season: 'Đang vào mùa' },
  { name: 'Quà từ Huế', summary: 'Sản phẩm từ các gian hàng đã duyệt tại Huế.', province: '46' },
  { name: 'Đồ uống địa phương', summary: 'Từ cà phê rang đến các thức uống địa phương.', category: 'Đồ uống' },
  { name: 'OCOP 3 sao', summary: 'Chỉ sản phẩm có chứng nhận được xác minh và còn hiệu lực.', stars: 3 },
];

export default async function Page() {
  const db = database();
  const [entries,shelves] = await Promise.all([contentList(db),Promise.all(collections.map(async ({ name, summary, ...filters }) => ({ name, summary, filters,
    items: (await searchCatalog(db, 'product', '', 1, filters)).items.slice(0, 4) })))]);
  const ids = shelves.flatMap(shelf => shelf.items.map(item => item.id));
  // Display one actual offer per product, using the same SKU for price and pack.
  const offers = await db.selectDistinctOn([productSkus.product], {
    product: productSkus.product, shop: sql<string>`${applications.profile}->>'name'`,
    pack: productSkus.package, grams: productSkus.grams, price: productSkus.price,
  }).from(productSkus)
    .innerJoin(shops, eq(shops.id, productSkus.shop))
    .innerJoin(applications, eq(applications.id, shops.application))
    .where(inArray(productSkus.product, ids))
    .orderBy(asc(productSkus.product), asc(productSkus.price), asc(productSkus.id));
  const details = new Map(offers.map(offer => [offer.product, offer]));
  const articles = entries.filter(({content}) => content.kind !== 'policy' && content.kind !== 'faq');
  const policies = entries.filter(({content}) => content.kind === 'policy');
  const questions = entries.filter(({content}) => content.kind === 'faq');
  return <main className="account"><Link href="/">Miền Việt</Link><h1>Bộ sưu tập đặc sản</h1>
    {articles.length > 0 && <section><h2>Bài viết, câu chuyện HTX và bộ sưu tập</h2>
      <ul>{articles.map(({id,content}) => <li key={id}>{contentLabels[content.kind]} · <Link href={`/bo-suu-tap/${id}`}>{content.title}</Link></li>)}</ul>
    </section>}
    {shelves.map(({ name, summary, filters, items }) => <article key={name}><h2>{name}</h2><p>{summary}</p>
      {!items.length ? <p>Chưa có sản phẩm công bố trong bộ sưu tập này.</p> : <ul>{items.map(item => {
        const offer = details.get(item.id);
        return <li key={item.id}>
          <Link href={`/san-pham/${item.id}`}>{item.name}</Link>
          {offer && <div>{offer.shop} · {offer.pack} {offer.grams} g · {offer.price.toLocaleString('vi-VN')} đ</div>}
        </li>;
      })}</ul>}
      <Link href={'/tim-kiem?' + new URLSearchParams(Object.entries(filters).map(([key, value]) => [key, String(value)]))}>Xem toàn bộ kết quả</Link>
    </article>)}
    <h2>Chính sách mua hàng</h2>
    <p>Khách có thể hủy từng đơn trước khi bên vận chuyển nhận hàng. Sau khi giao, mở đơn để gửi yêu cầu hậu mãi theo dòng hàng.</p>
    <p>Thanh toán và hoàn tiền trong bản trình diễn dùng giao dịch mô phỏng.</p>
    {policies.length > 0 && <ul>{policies.map(({id,content}) => <li key={id}><Link href={`/bo-suu-tap/${id}`}>{content.title}</Link></li>)}</ul>}
    <h2>Câu hỏi thường gặp</h2>{questions.map(({id,content}) => <details key={id}><summary>{content.title}</summary>
      <p style={{whiteSpace:'pre-wrap'}}>{content.body}</p><Link href={`/bo-suu-tap/${id}`}>Xem chi tiết</Link>
    </details>)}<details><summary>Mã QR sản phẩm và mã QR lô khác nhau thế nào?</summary><p>Mã sản phẩm mở trang giới thiệu. Mã lô mở trang truy xuất và cảnh báo riêng của lô.</p></details>
    <details><summary>Kết quả tìm kiếm được công bố khi nào?</summary><p>Chỉ thông tin đã được duyệt và còn đủ điều kiện công khai được hiển thị.</p></details>
    <Link href="/tim-kiem">Tìm sản phẩm, gian hàng hoặc HTX</Link>
  </main>;
}
