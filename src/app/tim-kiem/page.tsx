import { catalogOffers, OfferPhoto } from '../catalog-offers';
import { productHref } from '../catalog-navigation';
import { ratingSummaries, ratingText } from '../../server/ratings';
import { Typeahead } from './typeahead';
import { categories } from '../../server/categories';
import Link from 'next/link';
import { database } from '../../server/account';
import {
  sorting,

  parseSearchFilters,
  searchCatalog,
  searchGroups,
  type SearchGroup,
} from '../../server/catalog-search';
import { provinces } from '../../server/provinces';
import { seasons } from '../../server/catalog-draft';
import '../tai-khoan/style.css';

const labels = { product: 'Sản phẩm', shop: 'Gian hàng', cooperative: 'Hợp tác xã' };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const q = typeof params.q === 'string' ? params.q.slice(0, 120) : '';
  const group = searchGroups.includes(params.group as SearchGroup) ? (params.group as SearchGroup) : 'product';
  const index = Number(params.page ?? 1);
  const page = Number.isInteger(index) && index > 0 && index <= 1000 ? index : 1;
  const query = new URLSearchParams(
    Object.entries(params).flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : [])),
  );
  const filters = parseSearchFilters(query);
  const currentResults = query.size ? '/tim-kiem?' + query : '/tim-kiem';
  const [sampleCategories, { items, hasNext, suggestions, relatedCategories }] = await Promise.all([
    categories(database()).then(rows => rows.map(x => x.name)),
    searchCatalog(database(), group, q, page, filters),
  ]);
  const db = database();
  const ids = group === 'product' ? items.map(item => item.id) : [];
  const [scores, offers] = await Promise.all([ratingSummaries(db, ids), catalogOffers(db, ids)]);
  const href = (target: SearchGroup, index = 1, category?: string) => {
    const query = new URLSearchParams({ q: category ? '' : q, group: target, page: String(index) });
    if (target === 'product')
      for (const [key, value] of Object.entries({ ...filters, category: category ?? filters.category }))
        if (value !== undefined && value !== false) query.set(key, value === true ? '1' : String(value));
    return '/tim-kiem?' + query;
  };
  return (
    <main className="account discover">

      <h1>Tìm đặc sản</h1>
      <Link href="/bo-suu-tap">Bộ sưu tập đặc sản</Link>
      <form key={href(group, page)}>
        <Typeahead key={q} query={q} group={group} />
        <input type="hidden" name="group" value={group} />
        {group === 'product' && (
          <>
            <label>
              Danh mục
              <select name="category" defaultValue={filters.category ?? ''}>
                <option value="">Tất cả</option>
                {filters.category && !sampleCategories.includes(filters.category) && (
                  <option>{filters.category}</option>
                )}
                {sampleCategories.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              Mùa vụ
              <select name="season" defaultValue={filters.season ?? ''}>
                <option value="">Tất cả</option>
                {seasons.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label>
              Địa phương
              <select name="province" defaultValue={filters.province ?? ''}>
                <option value="">Tất cả</option>
                {Object.entries(provinces).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hạng sao OCOP
              <select name="stars" defaultValue={filters.stars ?? ''}>
                <option value="">Tất cả</option>
                <option value="all">OCOP còn hiệu lực</option>
                {[3, 4, 5].map((stars) => (
                  <option key={stars} value={stars}>
                    {stars} sao
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giao được đến
              <select name="destination" defaultValue={filters.destination ?? ''}>
                <option value="">Mọi nơi</option>
                {Object.entries(provinces).map(([code, n]) => (
                  <option key={code} value={code}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Điểm người mua
              <select name="rating" defaultValue={filters.rating ?? ''}>
                <option value="">Tất cả</option>
                {[3, 4, 4.5, 5].map((v) => (
                  <option key={v} value={v}>
                    Từ {v}/5
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sắp xếp
              <select name="sort" defaultValue={filters.sort}>
                {Object.entries(sorting).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giá tối thiểu (đồng)
              <input name="minPrice" type="number" min="0" defaultValue={filters.minPrice} />
            </label>
            <label>
              Giá tối đa (đồng)
              <input name="maxPrice" type="number" min="0" defaultValue={filters.maxPrice} />
            </label>
            <label>
              <input name="inStock" type="checkbox" value="1" defaultChecked={filters.inStock} /> Chỉ sản phẩm
              còn tồn
            </label>
          </>
        )}
        <button>Tìm kiếm</button>
      </form>
      <Link href="/tim-kiem">Bỏ bộ lọc</Link>
      <nav aria-label="Nhóm kết quả">
        {searchGroups.map((item) => (
          <p key={item}>
            <Link aria-current={item === group ? 'page' : undefined} href={href(item)}>
              {labels[item]}
            </Link>
          </p>
        ))}
      </nav>
      {!items.length ? (
        <p role="status">Không tìm thấy kết quả.</p>
      ) : (
        <ul className="search-results">
          {items.map((item) => (
            <li key={item.id}>
              {group === 'product' ? (
                <>
                  <OfferPhoto offer={offers.get(item.id)} />
                  <Link href={productHref(item.id, currentResults, filters.destination)}>{item.name}</Link>
                  <span>{offers.get(item.id)?.shop}</span>
                  <small>{scores.get(item.id) ?? ratingText([])}</small>
                </>
              ) : (
                <Link href={`/${group === 'shop' ? 'gian-hang' : 'htx'}/${item.id}`}>{item.name}</Link>
              )}
            </li>
          ))}
        </ul>
      )}
      {suggestions.length > 0 && (
        <section>
          <h2>Gợi ý gần đúng</h2>
          <ul>
            {suggestions.map((item) => (
              <li key={item.id}>
                <Link href={productHref(item.id, currentResults, filters.destination)}>{item.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {relatedCategories.length > 0 && (
        <section aria-labelledby="related-categories">
          <h2 id="related-categories">Danh mục liên quan</h2>
          <ul>{relatedCategories.map(category => <li key={category}><Link href={href('product', 1, category)}>{category}</Link></li>)}</ul>
        </section>
      )}
      {page > 1 && <Link href={href(group, page - 1)}>Trang trước</Link>}{' '}
      {hasNext && page < 1000 && <Link href={href(group, page + 1)}>Trang sau</Link>}
    </main>
  );
}
