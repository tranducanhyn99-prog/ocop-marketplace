import Link from 'next/link';
import { reportPermissions } from '../../server/reports';
import { desc } from 'drizzle-orm';
import { events } from '../../server/schema';
import { redirect } from 'next/navigation';
import { dashboardAllowed } from '../../server/dashboard';
import { database } from '../../server/account';
import { grantKey, shopResource } from '../../server/access';
import { canAccess } from '../../server/authorization';
import { selectWorkspace, workspace } from '../../server/session';
import '../tai-khoan/style.css';

async function changeRole(form: FormData) {
  'use server';
  const ok = await selectWorkspace(String(form.get('grant') ?? ''));
  redirect(ok ? '/khong-gian' : '/khong-gian?invalid=1');
}

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ invalid?: string }> }) {
  const context = await workspace();
  if (!context) redirect('/tai-khoan?next=/khong-gian');
  const { active, grants } = context;
  const query = await searchParams;
  const shop = active.scope.kind === 'shop' ? await shopResource(database(), active.scope.id) : undefined;
  const audit = canAccess(active, { action: 'admin:grants:manage', target: { kind: 'platform' } })
    ? await database().select().from(events).orderBy(desc(events.at)).limit(50) : [];
  return <main className="account role-hub">
    <h1>Không gian làm việc</h1>
    <p>Vai trò hiện tại: <strong>{active.role}</strong></p>
    {query.invalid && <p role="alert">Vai trò không được cấp hoặc đã bị thu hồi.</p>}
    <form action={changeRole}>
      <label>Vai trò và phạm vi<select name="grant" defaultValue={grantKey(active)}>
        {grants.map((grant) => <option key={grantKey(grant)} value={grantKey(grant)}>
          {grant.role}{'id' in grant.scope && grant.scope.kind !== 'self' ? ` · ${grant.scope.id}` : ''}
        </option>)}
      </select></label>
      <button>Chuyển vai trò</button>
    </form>
    <nav className="workspace-links" aria-label="Chức năng theo vai trò">
      <Link href="/tai-khoan">Tài khoản</Link>
      {dashboardAllowed(active) && <Link href="/tong-quan">Tổng quan hoạt động</Link>}
      <Link href="/thong-bao">Thông báo và cảnh báo</Link>
      {['Seller','Moderator','Admin'].includes(active.role)&&<Link href="/vi-pham">Vi phạm và xem xét lại</Link>}{['Seller','Moderator'].includes(active.role)&&<Link href="/danh-gia">Đánh giá sau mua</Link>}
      {['Producer', 'Seller', 'CooperativeManager'].includes(active.role) && <Link href="/san-pham-nhap">Sản phẩm bản nháp</Link>}
      {shop && canAccess(active, { action: 'shop:manage', target: { kind: 'shop', id: shop.id } }) && <Link href="/vung-giao">Cấu hình vùng giao</Link>}
      {shop && canAccess(active, { action: 'inventory:manage', target: { kind: 'shop', id: shop.id } }) && <Link href="/kho-hang">Kho theo lô</Link>}
      {active.role === 'Moderator' && <><Link href="/duyet-san-pham">Duyệt sản phẩm</Link><Link href="/xac-minh-ocop">Xác minh OCOP</Link></>}
      {['Producer', 'CooperativeManager'].includes(active.role) && <Link href="/lien-ket-san-pham">Liên kết từng sản phẩm với HTX</Link>}
      {['Admin','Seller','CooperativeManager'].includes(active.role)&&<Link href="/danh-muc">Danh mục ngành hàng</Link>}
      {canAccess(active,{action:'marketplace:administer',target:{kind:'platform'}}) && <Link href="/quan-tri-noi-dung">Quản trị nội dung</Link>}
      {['Seller','CooperativeManager'].includes(active.role)&&<Link href="/ho-so-ocop">Hồ sơ và gia hạn OCOP</Link>}
      {['Producer','CooperativeManager'].includes(active.role)&&<Link href="/nhat-ky-lo">Nhật ký sản xuất theo lô</Link>}
      <Link href="/ho-so-san-xuat">Hồ sơ sản xuất và liên kết HTX</Link>
      {active.scope.kind === 'cooperative' && <Link href={`/htx/${active.scope.id}`}>Trang HTX công khai</Link>}
      {shop && <Link href={`/gian-hang/${shop.id}`}>Trang gian hàng công khai</Link>}
      {shop && (canAccess(active,{action:'inventory:manage',target:{kind:'shop',id:shop.id}})||canAccess(active,{action:'orders:fulfill',target:{kind:'shop',id:shop.id}})) && <Link href="/don-ban">Đơn bán và bàn giao</Link>}
      {shop && canAccess(active, { action: 'settlement:manage', target: { kind: 'shop', id: shop.id } }) && <Link href="/tra-soat">Thanh toán cần tra soát</Link>}
      {reportPermissions(active).kinds.length > 0 && <Link href="/bao-cao">Báo cáo Phase 9</Link>}
      {shop && canAccess(active,{action:'revenue:read',target:{kind:'shop',id:shop.id}}) && <Link href="/tai-chinh">Tài chính gian hàng</Link>}
      {(active.role === 'SupportStaff' || active.role === 'Admin') && <Link href="/hau-mai">Hồ sơ hậu mãi</Link>}
      {active.role === 'Customer' && <><Link href="/yeu-thich">Yêu thích và theo dõi</Link><Link href="/dia-chi">Địa chỉ và điện thoại</Link><Link href="/dat-hang">Giỏ hàng</Link><Link href="/don-hang">Đơn của tôi</Link></>}
    </nav>
    {active.role === 'SuperAdmin' && <section>
      <h2>Nhật ký quyền và vận hành</h2>
      {!audit.length && <p>Chưa có sự kiện.</p>}
      <ul>{audit.map((event) => <li key={event.id}>
        {event.at.toISOString()} · {event.actor} · {event.role} · {event.target} · {event.before} → {event.after} · {event.reason} · {event.result}
      </li>)}</ul>
    </section>}
    {shop && <nav aria-label="Quyền gian hàng">
      {(['shop:manage', 'inventory:manage', 'orders:fulfill', 'revenue:read'] as const).map((action) =>
        canAccess(active, { action, target: { kind: 'shop', id: shop.id } }) &&
        <p key={action}>{shop.name} · {action === 'revenue:read' ? 'Có quyền xem doanh thu' : action}</p>,
      )}
    </nav>}
  </main>;
}
