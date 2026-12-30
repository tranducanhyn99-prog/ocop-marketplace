import { and, eq } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import type { Grant } from './authorization';
import { uploaded } from './product-images';
import { confirmCooperativeDraft, createCooperativeDraft, declareProductionSite } from './producer-profile';
import { applications, cooperativeRecords as records, productionSites, shops, users } from './schema';
import { provinces, validProvince } from './provinces';

const uuid = (id: string) => /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id);
const forProducer = (id: string) => eq(records.producer, id);
const activeMembership = and(eq(records.kind, 'membership'), eq(records.status, 'active'));

export async function requireCooperativeMembersMatchApproval(tx: DB, owner: string, profile: Record<string, string>) {
  // Membership activation and active members' site edits take a shared lock on this shop.
  const [shop] = await tx.select({ id: shops.id }).from(shops).where(eq(shops.owner, owner)).for('update');
  if (!shop) return;
  const members = await tx.select({ province: productionSites.province }).from(records)
    .leftJoin(productionSites, eq(productionSites.producer, records.producer))
    .where(and(eq(records.cooperative, shop.id), activeMembership));
  requireThat(
    members.every(({ province }) => profile.kind === 'HTX' && validProvince(profile.province) && province === profile.province),
    'Kết thúc liên kết HTX đang hiệu lực trước khi duyệt hồ sơ khác tỉnh/thành hoặc loại chủ thể.',
  );
}

async function approvedShop(db: DB, id: string, lock = false) {
  if (!uuid(id)) return;
  if (lock) {
    // Read the approved profile in a fresh statement after any concurrent approval commits.
    const [shop] = await db.select({ id: shops.id }).from(shops).where(eq(shops.id, id)).for('share');
    if (!shop) return;
  }
  const [row] = await db.select({ activatedAt: shops.activatedAt, profile: applications.profile }).from(shops)
    .innerJoin(applications, eq(shops.application, applications.id)).where(and(eq(shops.id, id), eq(applications.state, 'approved')));
  return row;
}

export async function publicShop(db: DB, id: string) {
  const row = await approvedShop(db, id);
  if (!row) return;
  const p = row.profile;
  return { id, isNew: !!row.activatedAt && row.activatedAt.getTime() <= Date.now() && Date.now() - row.activatedAt.getTime() < 30 * 86_400_000, cover: p.publicPhoto === 'hills' || uploaded.test(p.publicPhoto) ? p.publicPhoto : undefined, photo: p.publicPhoto === 'hills' ? '/market/hills.webp' : undefined, name: p.name, kind: p.kind, provinceCode: validProvince(p.province) ? p.province : undefined, province: provinces[p.province], story: p.publicStory, region: p.publicRegion, contact: p.publicContact };
}

export async function phase3Data(db: DB, active: Grant) {
  if (active.role === 'Producer' && active.scope.kind === 'self') {
    const id = active.scope.id;
    const [site] = await db.select().from(productionSites).where(eq(productionSites.producer, id));
    const coops = await db.select({ id: shops.id, name: applications.profile }).from(shops).innerJoin(applications, eq(shops.application, applications.id));
    return { site, coops: coops.filter((c) => c.name.kind === 'HTX').map((c) => ({ id: c.id, name: c.name.name })), rows: await db.select().from(records).where(forProducer(id)) };
  }
  if (active.role === 'CooperativeManager' && active.scope.kind === 'cooperative') {
    return { site: undefined, coops: [], rows: await db.select().from(records).where(eq(records.cooperative, active.scope.id)) };
  }
  return { site: undefined, coops: [], rows: [] };
}

export async function changeCooperative(db: DB, active: Grant, input: Record<string, string>) {
  const side = active.role === 'Producer' && active.scope.kind === 'self' ? 'producer' :
    active.role === 'CooperativeManager' && active.scope.kind === 'cooperative' ? 'cooperative' : null;
  requireThat(side && 'id' in active.scope, 'Chọn vai trò Producer hoặc quản lý HTX.');
  const producer = side === 'producer' ? active.scope.id : input.producer;
  const cooperative = side === 'cooperative' ? active.scope.id : input.cooperative;
  const action = input.action;
  const save = async (tx: DB, p: string, province: string, address: string) => {
    requireThat(validProvince(province) && address.length <= 500, 'Nơi sản xuất không hợp lệ.');
    // Both callers already hold the Producer row lock also used for membership changes.
    const [membership] = await tx.select({ cooperative: records.cooperative }).from(records).where(and(forProducer(p), activeMembership));
    if (membership) {
      const htx = await approvedShop(tx, membership.cooperative, true);
      requireThat(htx?.profile.kind === 'HTX' && htx.profile.province === province,
        'Kết thúc liên kết HTX hiện tại trước khi lưu nơi sản xuất khác tỉnh/thành.');
    }
    await tx.insert(productionSites).values({ producer: p, province, address }).onConflictDoUpdate({ target: productionSites.producer, set: { province, address } });
  };
  await db.transaction(async (tx) => {
    if (action === 'site') {
      requireThat(side === 'producer' && validProvince(input.province) && input.address.trim(), 'Nhập nơi sản xuất hợp lệ.');
      await tx.select({ id: users.id }).from(users).where(eq(users.id, producer)).for('update');
      const site = declareProductionSite(active, producer, { provinceCode: input.province, address: input.address });
      await save(tx, producer, site.productionSite.provinceCode, site.productionSite.address);
      return;
    }
    const isResponse = ['confirm', 'accept', 'decline', 'leave'].includes(action);
    requireThat(isResponse ? uuid(input.id) : uuid(producer) && uuid(cooperative), 'Mã hồ sơ không hợp lệ.');
    const row = isResponse ? (await tx.select().from(records).where(and(eq(records.id, input.id), side === 'producer' ? forProducer(producer) : eq(records.cooperative, cooperative))))[0] : undefined;
    if (isResponse) requireThat(row, 'Không tìm thấy hồ sơ trong phạm vi.');
    const p = row?.producer ?? producer, c = row?.cooperative ?? cooperative;
    const [user] = await tx.select({ producer: users.producer }).from(users).where(eq(users.id, p)).for('update');
    const htx = (await approvedShop(tx, c, action === 'accept'))?.profile;
    requireThat(user?.producer && htx?.kind === 'HTX', 'Cần Producer và HTX đã duyệt.');
    const related = and(forProducer(p), eq(records.cooperative, c));
    const [consent] = await tx.select().from(records).where(and(related, eq(records.kind, 'consent')));
    if (action === 'allow' || action === 'revoke') {
      requireThat(side === 'producer');
      if (consent) await tx.update(records).set({ status: action, changed: new Date() }).where(eq(records.id, consent.id));
      else if (action === 'allow') await tx.insert(records).values({ producer:p, cooperative:c, kind:'consent', status:action, sender:side });
    } else if (action === 'draft') {
      requireThat(side === 'cooperative' && consent?.status === 'allow' && validProvince(input.province) && input.address.trim() && input.address.length <= 500, 'Thiếu quyền nhập hộ hoặc nơi sản xuất không hợp lệ.');
      const draft = createCooperativeDraft(active, c, p, { provinceCode: input.province, address: input.address }, { producerId:p, cooperativeId:c, active:true });
      await tx.insert(records).values({ producer:p, cooperative:c, kind:'draft', status:'pending', sender:side, province:draft.productionSite.provinceCode, address:draft.productionSite.address });
    } else if (action === 'invite') {
      await tx.insert(records).values({ producer:p, cooperative:c, kind:'membership', status:'pending', sender:side }).onConflictDoNothing();
    } else if (row) {
      const [fresh] = await tx.select().from(records).where(eq(records.id, row.id)).for('update');
      const update = (status: string) => tx.update(records).set({ status, changed:new Date() }).where(eq(records.id, row.id));
      if (action === 'confirm') {
        requireThat(side === 'producer' && fresh.kind === 'draft' && fresh.status === 'pending' && consent?.status === 'allow', 'Không thể xác nhận bản nháp.');
        const { profile } = confirmCooperativeDraft(active, { producerId:p, cooperativeId:c, status:'pending', productionSite:{ provinceCode:fresh.province!, address:fresh.address! } });
        await save(tx, p, profile.productionSite.provinceCode, profile.productionSite.address);
        await update('confirmed');
      } else {
        requireThat(fresh.kind === 'membership');
        if (action === 'leave') { requireThat(fresh.status === 'active'); await update('ended'); return; }
        requireThat(fresh.status === 'pending' && fresh.sender !== side, 'Chỉ bên nhận được phản hồi yêu cầu đang chờ.');
        if (action === 'decline') { await update('declined'); return; }
        const [site] = await tx.select().from(productionSites).where(eq(productionSites.producer, p));
        requireThat(site && validProvince(htx.province) && site.province === htx.province, 'Nơi sản xuất và HTX phải cùng tỉnh/thành đã xác nhận.');
        const [existing] = await tx.select().from(records).where(and(forProducer(p), activeMembership));
        requireThat(!existing, 'Producer đã có liên kết hiệu lực.');
        await update('active');
      }
    } else requireThat(false);
  });
}
