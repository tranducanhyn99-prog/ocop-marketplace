import { and, eq } from 'drizzle-orm';
import type { DB } from './account';
import { permissionsByRole, type Grant, type Role } from './authorization';
import { applications, invitations, shops } from './schema';

export function grantKey(grant: Grant) {
  return `${grant.role}:${grant.scope.kind}:${'id' in grant.scope ? grant.scope.id : ''}`;
}

export async function grantsFor(db: DB, user: { id: string; platform: string | null; producer?: boolean }): Promise<Grant[]> {
  const grants: Grant[] = [{ role: 'Customer', scope: { kind: 'self', id: user.id } }];
  if (user.producer) grants.push({ role: 'Producer', scope: { kind: 'self', id: user.id } });
  if (user.platform && Object.hasOwn(permissionsByRole, user.platform)) {
    const role = user.platform as Role;
    if (permissionsByRole[role].scope === 'platform') grants.push({ role, scope: { kind: 'platform' } });
  }
  const [owned, employed] = await Promise.all([
    db.select({ id: shops.id, profile: applications.profile }).from(shops)
      .innerJoin(applications, eq(applications.id, shops.application)).where(eq(shops.owner, user.id)),
    db.select().from(invitations).where(and(eq(invitations.member, user.id), eq(invitations.status, 'active'))),
  ]);
  for (const shop of owned) {
    grants.push({ role: 'Seller', scope: { kind: 'shop', id: shop.id } });
    if (shop.profile.kind === 'HTX') grants.push({ role: 'CooperativeManager', scope: { kind: 'cooperative', id: shop.id } });
  }
  for (const row of employed) {
    if (row.role === 'WarehouseStaff' || row.role === 'OrderStaff' || row.role === 'FinanceStaff') {
      grants.push({ role: row.role, scope: { kind: 'shop', id: row.shop } });
    }
  }
  return grants;
}

export async function shopResource(db: DB, id: string) {
  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) return undefined;
  const [row] = await db.select({ id: shops.id, profile: applications.profile }).from(shops)
    .innerJoin(applications, eq(applications.id, shops.application)).where(eq(shops.id, id));
  return row && { id: row.id, name: row.profile.name, cooperative: row.profile.kind === 'HTX' };
}
