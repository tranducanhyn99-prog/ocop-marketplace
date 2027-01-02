import { productHref } from './catalog-navigation';
import Link from 'next/link';
import { database } from '../server/account';
import { publicShopProducts } from '../server/public-product';

export async function PublicShopProducts({ shopId, back }: { shopId: string; back: string }) {
  const products = await publicShopProducts(database(), shopId);
  return <section aria-labelledby="public-shop-products">
    <h2 id="public-shop-products">Sản phẩm công bố</h2>
    {!products.length && <p>Chưa có sản phẩm công bố.</p>}
    {!products.some((product) => product.ocop) && <p>Chưa có chứng nhận OCOP còn hiệu lực.</p>}
    {products.map(({ id, name, skus, ocop }) => <article key={id} aria-labelledby={`product-${id}`}>
      <h3 id={`product-${id}`}><Link href={productHref(id, back)}>{name}</Link></h3>
      {ocop && <p>OCOP {ocop.stars} sao · hiệu lực đến {new Date(ocop.expiresAt.getTime() - 1).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}</p>}
      {skus.length > 0 && <ul>{skus.map((sku) => <li key={sku.code}>{sku.code} · {sku.package} · {sku.grams} g · {sku.price.toLocaleString('vi-VN')} đ</li>)}</ul>}
    </article>)}
  </section>;
}
