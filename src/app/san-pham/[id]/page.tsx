import { grantKey } from '../../../server/access';
import { selectWorkspace, workspace } from '../../../server/session';
import { productBack, productHref } from '../../catalog-navigation';
import {feedback,ratingText} from '../../../server/ratings';
import {Discussion} from '../../social';
import Link from 'next/link';
import { CatalogPhoto } from '../../catalog-photo';
import { notFound, redirect } from 'next/navigation';
import { database } from '../../../server/account';
import { publicProduct } from '../../../server/public-product';
import { publicShop } from '../../../server/cooperative';
import { searchCatalog } from '../../../server/catalog-search';
import { offer } from '../../../server/offers';
import { listDeliveryRoutes } from '../../../server/delivery';
import { provinces, validProvince } from '../../../server/provinces';
import { AddToCart } from '../../dat-hang/cart';
import { VisibleProduct } from './VisibleProduct';
import { CopyProductLink } from './share';
import '../../tai-khoan/style.css';
import './detail.css';

export const dynamic = 'force-dynamic';
const date = (d: Date) => d.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
const money = (n: number) => n.toLocaleString('vi-VN') + ' đ';
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { id } = await params,
    query = await searchParams,
    db = database();
  const back = productBack(query.back);
  const product = await publicProduct(db, id);
  if (!product) notFound();
  const reviews=await feedback(db,id);
  const { content, skus, ocop } = product;
  const sku = skus.find((x) => x.id === query.sku) ?? skus[0];
  if (!sku) notFound();
  const [shop, routes, related] = await Promise.all([
    publicShop(db, product.shop),
    listDeliveryRoutes(db, product.shop),
    searchCatalog(db, 'product', '', 1, { category: content.category }),
  ]);
  const province = validProvince(query.province) ? query.province : '';
  const supported = routes.filter((x) => x.province === province);
  const service =
    supported.find((x) => x.service === query.service)?.service ?? supported[0]?.service ?? 'standard';
  const qty = Number(query.quantity),
    quantity = Number.isSafeInteger(qty) && qty >= 1 && qty <= 1000 ? qty : 1;
  const ctx = await workspace();
  const selectedOptions = new URLSearchParams({
    sku: sku.id, province, service, quantity: String(quantity), back: back.href,
  });
  const currentProductHref = `/san-pham/${id}?${selectedOptions}`;
  const needsCustomer = ctx && ctx.active.role !== 'Customer';
  async function switchToCustomer() {
    'use server';
    const customer = (await workspace())?.grants.find(g => g.role === 'Customer');
    if (!customer || !await selectWorkspace(grantKey(customer))) redirect('/khong-gian?invalid=1');
    redirect(currentProductHref);
  }
  const choice = await offer(db, sku, province, service, quantity);
  const photo = sku.photo || content.photo || 'hills';
  const kind = content.shippingClass ?? (content.category === 'Nông sản' ? 'fresh' : 'regular');
  const canonical = process.env.MV_PUBLIC_ORIGIN
    ? new URL('/san-pham/' + id, process.env.MV_PUBLIC_ORIGIN).href
    : undefined;
  return (
    <main className="account harvest">
      <VisibleProduct key={id} product={id}/>
      <nav>
        <Link href={back.href}>← {back.label}</Link>
        {needsCustomer ? <Link href="/khong-gian">Không gian làm việc</Link> : <Link href="/dat-hang">Giỏ hàng</Link>}
      </nav>
      <div className="showcase">
        <section>
          <CatalogPhoto id={id} photo={photo}
            width={720}
            height={680}
            alt={sku.photo || content.photo ? content.name : 'Vùng nguyên liệu minh họa'}
            className="crop"
          />
          <Link href={'/gian-hang/' + product.shop}>
            {shop?.name || 'Gian hàng'} · {shop?.province || content.origin}
          </Link>
          <p>{shop?.story}</p>
          <p>{shop?.region}</p>
        </section>
        <section>
          <small>
            {content.category} · {content.season}
          </small>
          <h1>{content.name}</h1>
          {ocop && (
            <p className="seal">
              OCOP {ocop.stars} sao · Chứng nhận giả lập · Đến {date(new Date(+ocop.expiresAt - 1))}
            </p>
          )}
          <p>Đánh giá người mua · {ratingText(reviews)}</p>
 {reviews.map(r=><blockquote key={r.id}>{r.stars} ★ · {r.body}
 {Array.from({length:r.photos},(_,i)=><a key={i} href={'/danh-gia/anh?id='+r.id+'&i='+i}> Ảnh {i+1}</a>)}
 {r.reply&&<p>Gian hàng trả lời · {r.reply}</p>}</blockquote>)}
          <strong className="cost">{money(sku.price)}</strong>
          <h2>Quy cách</h2>
          <nav>
            {skus.map((x) => (
              <Link
                key={x.id}
                aria-current={x.id === sku.id ? 'true' : undefined}
                href={'?' + new URLSearchParams({ sku: x.id, province, service, back: back.href })}
                scroll={false}
              >
                {x.package} · {x.grams} g
              </Link>
            ))}
          </nav>
          <p>
            {sku.code} · Còn {choice.available} ·{' '}
            {choice.expiry ? 'Hạn dùng ' + date(choice.expiry) : 'Chưa có hạn dùng'}
          </p>
          <p>Bảo quản · {content.storage}</p>
          <form>
            <input type="hidden" name="sku" value={sku.id} />
            <input type="hidden" name="back" value={back.href} />
            <label>
              Giao đến
              <select key={province} name="province" defaultValue={province}>
                <option value="">Chọn tỉnh, thành phố</option>
                {Object.entries(provinces).map(([k, v]) => (
                  <option value={k} key={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            {supported.length > 0 && (
              <label>
                Dịch vụ
                <select key={service} name="service" defaultValue={service}>
                  {supported.map((x) => (
                    <option key={x.service} value={x.service}>
                      {x.service === 'express' ? 'Giao nhanh' : 'Tiêu chuẩn'} · {x.hours} giờ
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              Số lượng
              <input
                key={sku.id + quantity}
                type="number"
                min={1}
                max={Math.max(1, Math.min(1000, choice.available))}
                required
                name="quantity"
                defaultValue={Math.min(quantity, Math.max(1, choice.available))}
              />
            </label>
            <button>Cập nhật phí và số lượng</button>
          </form>
          {choice.error ? (
            <p role="alert">{choice.error}</p>
          ) : (
            <>
              {choice.eta && choice.fee !== null && (
                <p>
                  Giao dự kiến {choice.eta.toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · Phí mô phỏng {money(choice.fee)}
                </p>
              )}
              <p>
                {quantity} × {sku.package} · Tiền hàng {money(quantity * sku.price)}
              </p>
              {needsCustomer ? (
                <form action={switchToCustomer}>
                  <p>Để thêm vào giỏ hoặc mua ngay, hãy chuyển sang vai trò người mua.</p>
                  <button>Chuyển sang người mua</button>
                </form>
              ) : <AddToCart
                owner={ctx?.user.id ?? 'guest'}
                key={sku.id + quantity}
                sku={sku.id}
                name={content.name + ' · ' + sku.package}
                quantity={quantity}
                limit={choice.available}
              />}
            </>
          )}
          <p>
            Gửi yêu cầu đổi trả trong {kind === 'fresh' ? 24 : kind === 'fragile' ? 72 : 168} giờ sau khi nhận.
          </p>
        </section>
      </div>
      <h2>Từ vùng nguyên liệu</h2>
      <p>
        {content.manufacturer || shop?.name} · {content.origin} · {content.brand}
      </p>
      <p>Thành phần · {content.ingredients}</p>
      <p>Quy trình · {content.process}</p>
      {choice.lot && (
        <Link prefetch={false} href={'/truy-xuat/' + choice.lot}>
          Truy xuất lô dự kiến
        </Link>
      )}
      <CopyProductLink canonical={canonical} />
      <Link href={'/san-pham/' + id + '/qr'}>Mã QR trang sản phẩm</Link>
      <Discussion product={id} shop={product.shop} returnTo={currentProductHref}/>
      <h2>Cùng ngành hàng</h2>
      {related.items
        .filter((x) => x.id !== id)
        .slice(0, 4)
        .map((x) => (
          <Link key={x.id} href={productHref(x.id, back.href, province)}>
            {x.name}
          </Link>
        ))}
      <Link href={'/tim-kiem?category=' + encodeURIComponent(content.category)}>
        Xem thêm {content.category}
      </Link>
    </main>
  );
}
