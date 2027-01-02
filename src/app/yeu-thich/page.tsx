import { productHref } from '../catalog-navigation';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { workspace } from '../../server/session';
import '../tai-khoan/style.css';
import { saved } from '../../server/social';
import { Toggle } from '../social';
export default async function Page({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=/yeu-thich');
  const list = ctx.active.role === 'Customer' ? await saved(database(), ctx.user.id) : null;
  return (
    <main className="account">
      <Link href="/khong-gian">Không gian làm việc</Link>
      <h1>Đã lưu</h1>
      <p role="status">{(await searchParams).msg}</p>
      {list ? (
        <>
          <h2>Sản phẩm yêu thích · {list.products.length}</h2>
          {list.products.map((p) => (
            <div key={p.id}>
              <Link href={productHref(p.id, '/yeu-thich')}>{p.name}</Link>
              <Toggle shop={false} id={p.id} on />
            </div>
          ))}
          <h2>Gian hàng đang theo dõi · {list.shops.length}</h2>
          {list.shops.map((p) => (
            <div key={p.id}>
              <Link href={'/gian-hang/' + p.id}>{p.name}</Link>
              <Toggle shop id={p.id} on />
            </div>
          ))}
        </>
      ) : (
        <p>Chọn vai trò người mua để xem danh sách.</p>
      )}
      <Link href="/tim-kiem">Khám phá đặc sản</Link>
    </main>
  );
}
