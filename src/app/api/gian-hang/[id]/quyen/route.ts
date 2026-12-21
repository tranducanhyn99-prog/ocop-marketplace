import { database } from '../../../../../server/account';
import { shopResource } from '../../../../../server/access';
import { canAccess } from '../../../../../server/authorization';
import { workspace } from '../../../../../server/session';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const context = await workspace();
  if (!context) return new Response(null, { status: 401 });
  const shop = await shopResource(database(), (await params).id);
  if (!shop) return new Response(null, { status: 404 });
  const actions = (['shop:manage', 'inventory:manage', 'orders:fulfill', 'revenue:read'] as const)
    .filter((action) => canAccess(context.active, { action, target: { kind: 'shop', id: shop.id } }));
  if (!actions.length) return new Response(null, { status: 404 });
  return Response.json({ shop: { id: shop.id, name: shop.name }, actions }, { headers: { 'Cache-Control': 'no-store' } });
}
