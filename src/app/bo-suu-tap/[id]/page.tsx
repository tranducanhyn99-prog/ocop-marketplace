import { productHref } from '../../catalog-navigation';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { database } from '../../../server/account';
import { contentDetail, contentLabels } from '../../../server/editorial';
import { provinces } from '../../../server/provinces';
import '../../tai-khoan/style.css';

export const dynamic = 'force-dynamic';

export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  const row = await contentDetail(database(),id);
  if (!row) notFound();
  const {content,shop,products} = row;
  return <main className="account">
    <Link href="/bo-suu-tap">Bộ sưu tập và bài viết</Link>
    <article>
      <p>{contentLabels[content.kind]}</p>
      <h1>{content.title}</h1>
      {content.province && <p><Link href={`/tim-kiem?province=${content.province}`}>{provinces[content.province]}</Link></p>}
      {shop && <p><Link href={`/htx/${shop.id}`}>{shop.name}</Link></p>}
      <p style={{whiteSpace:'pre-wrap'}}>{content.body}</p>
      {products.length > 0 && <ul>{products.map(product =>
        <li key={product.id}><Link href={productHref(product.id, `/bo-suu-tap/${id}`)}>{product.name}</Link></li>)}</ul>}
    </article>
  </main>;
}
