import Link from 'next/link';
import { database } from '../../server/account';
import { searchCatalog } from '../../server/catalog-search';
import '../tai-khoan/style.css';

export const dynamic = 'force-dynamic';

const collections = [
  { name: 'Đặc sản đang vào mùa', summary: 'Khám phá những sản vật được nhà sản xuất công bố đang vào mùa.', season: 'Đang vào mùa' },
  { name: 'Quà từ Huế', summary: 'Sản phẩm từ các gian hàng đã duyệt tại Huế.', province: '46' },
  { name: 'Đồ uống địa phương', summary: 'Từ cà phê rang đến các thức uống địa phương.', category: 'Đồ uống' },
  { name: 'OCOP 3 sao', summary: 'Chỉ sản phẩm có chứng nhận được xác minh và còn hiệu lực.', stars: 3 },
];

export default async function Page() {
  const shelves = await Promise.all(collections.map(async ({ name, summary, ...filters }) => ({ name, summary, filters,
    items: (await searchCatalog(database(), 'product', '', 1, filters)).items.slice(0, 4) })));
  return <main className="account"><Link href="/">Miền Việt</Link><h1>Bộ sưu tập đặc sản</h1>
    {shelves.map(({ name, summary, filters, items }) => <article key={name}><h2>{name}</h2><p>{summary}</p>
      {!items.length ? <p>Chưa có sản phẩm công bố trong bộ sưu tập này.</p> : <ul>{items.map((item) => <li key={item.id}><Link href={`/san-pham/${item.id}`}>{item.name}</Link></li>)}</ul>}
      <Link href={'/tim-kiem?' + new URLSearchParams(Object.entries(filters).map(([key, value]) => [key, String(value)]))}>Xem toàn bộ kết quả</Link>
    </article>)}
    <h2>Câu hỏi thường gặp</h2><details><summary>Mã QR sản phẩm và mã QR lô khác nhau thế nào?</summary><p>Mã sản phẩm mở trang giới thiệu. Mã lô mở trang truy xuất và cảnh báo riêng của lô.</p></details>
    <details><summary>Kết quả tìm kiếm được công bố khi nào?</summary><p>Chỉ thông tin đã được duyệt và còn đủ điều kiện công khai được hiển thị.</p></details>
    <Link href="/tim-kiem">Tìm sản phẩm, gian hàng hoặc HTX</Link>
  </main>;
}
