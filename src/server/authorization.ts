type Scope =
  | { kind: 'public' }
  | { kind: 'platform' }
  | { kind: 'self' | 'shop' | 'cooperative'; id: string };

export const permissionsByRole = {
  Guest: { scope: 'public', actions: ['public:read', 'public:cart'] },
  Customer: { scope: 'self', actions: ['orders:own', 'address:manage', 'review:own', 'complaint:own'] },
  Producer: { scope: 'self', actions: ['producer:manage'] },
  Seller: { scope: 'shop', actions: ['shop:manage', 'shop:staff:manage', 'orders:fulfill', 'inventory:manage', 'revenue:read'] },
  CooperativeManager: { scope: 'cooperative', actions: ['cooperative:manage'] },
  WarehouseStaff: { scope: 'shop', actions: ['inventory:manage'] },
  OrderStaff: { scope: 'shop', actions: ['orders:fulfill'] },
  Moderator: { scope: 'platform', actions: ['moderation:review'] },
  SupportStaff: { scope: 'platform', actions: ['support:resolve'] },
  FinanceStaff: { scope: 'shop', actions: ['revenue:read', 'settlement:manage', 'refund:manage'] },
  Admin: { scope: 'platform', actions: ['marketplace:administer', 'dispute:arbitrate'] },
  SuperAdmin: { scope: 'platform', actions: ['admin:grants:manage', 'system:configure'] },
} as const satisfies Record<string, { scope: Scope['kind']; actions: readonly string[] }>;

export type Role = keyof typeof permissionsByRole;
export type Grant = { role: Role; scope: Exclude<Scope, { kind: 'public' }> };
export type Request = {
  action: (typeof permissionsByRole)[Role]['actions'][number];
  target: Scope;
};

// The caller resolves the active grant from trusted server state and the target
// scope from the loaded resource; neither can be set by request parameters.
export function canAccess(activeGrant: Grant | null, { action, target }: Request): boolean {
  if (target.kind === 'public') return permissionsByRole.Guest.actions.some((item) => item === action);
  if (!activeGrant || !Object.hasOwn(permissionsByRole, activeGrant.role)) return false;

  const rule = permissionsByRole[activeGrant.role];
  const grantScope = activeGrant.scope;
  if (rule.scope !== target.kind || grantScope.kind !== target.kind) return false;
  if (target.kind !== 'platform' && (!target.id || !('id' in grantScope) || grantScope.id !== target.id)) return false;
  return rule.actions.some((item) => item === action);
}
