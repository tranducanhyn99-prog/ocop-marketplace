import Link from 'next/link';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { applications } from '../../server/schema';
import { database } from '../../server/account';
import { viewer } from '../../server/session';
import { settings } from '../../server/settings';
import { labels } from '../../server/review';
import { CatalogPhoto } from '../catalog-photo';
import { attachments, fields } from '../../server/seller';
import { decision } from '../ban-hang/decision';
import { provinces } from '../../server/provinces';
import '../tai-khoan/style.css';
export default async function Queue({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const u = await viewer(),
    q = await searchParams;
  if (!u || (u.platform !== 'Moderator' && u.platform !== 'Admin')) redirect('/tai-khoan');
  const state = u.platform === 'Admin' ? 'appeal' : 'pending';
  const rules=await settings(database());
  const now=new Date();
  const list = await database()
    .select()
    .from(applications)
    .where(eq(applications.state, state))
    .orderBy(applications.created);
  return (
    <main className="account">
      <Link href="/tai-khoan">← Tài khoản</Link>
      <h1>{labels[state]}</h1>
      {q.msg && <p role="status">{q.msg}</p>}
      {!list.length && <p>Chưa có hồ sơ.</p>}
      {list.map((a) => (
        <article key={a.id}>
          <h2>
            {a.profile.kind} · {a.profile.name}
          </h2>
          {a.profile.publicPhoto && <CatalogPhoto shop draft id={String(a.id)} photo={a.profile.publicPhoto} width={240} height={135} alt="Ảnh bìa sẽ công khai"/>}
          {(+now - +a.created >= rules.review*3600000) && <strong>Quá hạn {rules.review} giờ</strong>}
          {a.reason && <p>{a.reason}</p>}
          <p>Tỉnh/thành sản xuất · {provinces[a.profile.province] ?? 'Chưa khai báo'}</p>
          {Object.entries(fields).map(([k, label]) => (
            <div key={k}>
              {label} · {a.profile[k]}
            </div>
          ))}
          {Object.entries(attachments).map(([k, v]) => (
            <a key={k} href={'/api/documents?id=' + a.id + '&kind=' + k}>
              {v}
            </a>
          ))}
          <form action={decision}>
            <input type="hidden" name="id" value={a.id} />
            <label>
              Lý do
              <input name="reason" maxLength={500} required />
            </label>
            {['approved', 'returned', 'rejected'].map((k) => (
              <button name="action" key={k} value={k}>
                {labels[k]}
              </button>
            ))}
          </form>
        </article>
      ))}
    </main>
  );
}
