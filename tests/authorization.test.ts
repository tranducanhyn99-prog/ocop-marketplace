import { describe, expect, it } from 'vitest';
import { canAccess, permissionsByRole } from '../src/server/authorization';
import type { Grant, Request } from '../src/server/authorization';

// Fixtures never become sessions or enter the running application.
const shops = { x: 'shop-x', y: 'shop-y' };
const sellerX: Grant = { role: 'Seller', scope: { kind: 'shop', id: shops.x } };
const warehouseY: Grant = { role: 'WarehouseStaff', scope: { kind: 'shop', id: shops.y } };
const shopRevenue = (id: string): Request => ({ action: 'revenue:read', target: { kind: 'shop', id } });
const privateShopActions = ['shop:manage', 'shop:staff:manage', 'orders:fulfill', 'inventory:manage', 'revenue:read'] as const;

it('lists each of the 12 P0 roles, including Guest', () => {
  expect(Object.keys(permissionsByRole)).toEqual([
    'Guest', 'Customer', 'Producer', 'Seller', 'CooperativeManager', 'WarehouseStaff',
    'OrderStaff', 'Moderator', 'SupportStaff', 'FinanceStaff', 'Admin', 'SuperAdmin',
  ]);
});

it('allows public discovery for guests but denies private access without a grant', () => {
  expect(canAccess(null, { action: 'public:read', target: { kind: 'public' } })).toBe(true);
  expect(canAccess(null, shopRevenue(shops.x))).toBe(false);
  expect(canAccess(sellerX, { action: 'public:cart', target: { kind: 'public' } })).toBe(true);
});

it('matches the resource scope from the loaded record, not the shop in the URL', () => {
  const orders = [{ id: 'order-x', shopId: shops.x }, { id: 'order-y', shopId: shops.y }];
  const staffX: Grant = { role: 'OrderStaff', scope: { kind: 'shop', id: shops.x } };
  const allowed = orders.map((order) => canAccess(staffX, {
    action: 'orders:fulfill', target: { kind: 'shop', id: order.shopId },
  }));
  expect(allowed).toEqual([true, false]);
});

it.each(privateShopActions)('denies a second shop for a seller performing %s', (action) => {
  expect(canAccess(sellerX, { action, target: { kind: 'shop', id: shops.x } })).toBe(true);
  expect(canAccess(sellerX, { action, target: { kind: 'shop', id: shops.y } })).toBe(false);
});

it('does not merge grants when the same account switches active role', () => {
  const [activeInShopX, activeInShopY] = [sellerX, warehouseY];
  expect(canAccess(activeInShopX, shopRevenue(shops.x))).toBe(true);
  expect(canAccess(activeInShopY, shopRevenue(shops.x))).toBe(false);
  expect(canAccess(activeInShopY, shopRevenue(shops.y))).toBe(false);
  expect(canAccess(activeInShopY, { action: 'inventory:manage', target: { kind: 'shop', id: shops.y } })).toBe(true);
});

it('allows only explicitly granted finance in the matching shop', () => {
  const financeY: Grant = { role: 'FinanceStaff', scope: { kind: 'shop', id: shops.y } };
  const staffY: Grant = { role: 'OrderStaff', scope: { kind: 'shop', id: shops.y } };
  const admin: Grant = { role: 'Admin', scope: { kind: 'platform' } };
  expect(canAccess(financeY, shopRevenue(shops.y))).toBe(true);
  expect(canAccess(financeY, shopRevenue(shops.x))).toBe(false);
  expect(canAccess(staffY, shopRevenue(shops.y))).toBe(false);
  expect(canAccess(admin, shopRevenue(shops.y))).toBe(false);
});

const scopedExamples: [Grant, Request][] = [
  [{ role: 'Producer', scope: { kind: 'self', id: 'user-a' } }, { action: 'producer:manage', target: { kind: 'self', id: 'user-a' } }],
  [{ role: 'Moderator', scope: { kind: 'platform' } }, { action: 'moderation:review', target: { kind: 'platform' } }],
  [{ role: 'SupportStaff', scope: { kind: 'platform' } }, { action: 'support:resolve', target: { kind: 'platform' } }],
  [{ role: 'Admin', scope: { kind: 'platform' } }, { action: 'dispute:arbitrate', target: { kind: 'platform' } }],
  [{ role: 'SuperAdmin', scope: { kind: 'platform' } }, { action: 'admin:grants:manage', target: { kind: 'platform' } }],
];

it.each(scopedExamples)('allows the explicit action for %o', (grant, request) => {
  expect(canAccess(grant, request)).toBe(true);
  expect(canAccess(null, request)).toBe(false);
});

it('does not grant system administration through the operational Admin role', () => {
  expect(canAccess({ role: 'Admin', scope: { kind: 'platform' } }, {
    action: 'admin:grants:manage', target: { kind: 'platform' },
  })).toBe(false);
});

describe('scope types are not interchangeable', () => {
  it('checks ownership for customer and producer records', () => {
    const own: Grant = { role: 'Customer', scope: { kind: 'self', id: 'user-a' } };
    expect(canAccess(own, { action: 'address:manage', target: { kind: 'self', id: 'user-a' } })).toBe(true);
    expect(canAccess(own, { action: 'address:manage', target: { kind: 'self', id: 'user-b' } })).toBe(false);
    expect(canAccess(own, { action: 'producer:manage', target: { kind: 'self', id: 'user-a' } })).toBe(false);
  });

  it('isolates cooperatives even when a shop has the same ID', () => {
    const manager: Grant = { role: 'CooperativeManager', scope: { kind: 'cooperative', id: shops.x } };
    expect(canAccess(manager, { action: 'cooperative:manage', target: { kind: 'cooperative', id: shops.x } })).toBe(true);
    expect(canAccess(manager, { action: 'cooperative:manage', target: { kind: 'cooperative', id: shops.y } })).toBe(false);
    expect(canAccess(manager, { action: 'cooperative:manage', target: { kind: 'shop', id: shops.x } })).toBe(false);
    expect(canAccess(manager, shopRevenue(shops.x))).toBe(false);
  });

  it('fails closed for a platform grant on a role that requires a shop', () => {
    const invalidGrant: Grant = { role: 'Seller', scope: { kind: 'platform' } };
    expect(canAccess(invalidGrant, { action: 'revenue:read', target: { kind: 'platform' } })).toBe(false);
  });
});
