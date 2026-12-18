import { canAccess } from './authorization';
import type { Grant } from './authorization';

export type ProductionSite = { provinceCode: string; address: string };
export type ProducerProfile = { producerId: string; productionSite: ProductionSite };
export type CooperativeDraft = ProducerProfile & { cooperativeId: string; status: 'pending' | 'confirmed' };
export type DraftConsent = { producerId: string; cooperativeId: string; active: boolean };

function normalizeSite({ provinceCode, address }: ProductionSite): ProductionSite {
  const site = { provinceCode: provinceCode.trim(), address: address.trim() };
  if (!site.provinceCode || !site.address) throw new Error('Cần mã tỉnh/thành và địa chỉ sản xuất.');
  return site;
}

export function declareProductionSite(actor: Grant | null, producerId: string, site: ProductionSite): ProducerProfile {
  if (!canAccess(actor, { action: 'producer:manage', target: { kind: 'self', id: producerId } })) {
    throw new Error('Chỉ người sản xuất được xác nhận hồ sơ của mình.');
  }
  return { producerId, productionSite: normalizeSite(site) };
}

export function createCooperativeDraft(
  actor: Grant | null,
  cooperativeId: string,
  producerId: string,
  site: ProductionSite,
  consent: DraftConsent | null,
): CooperativeDraft {
  // Consent is a server-loaded authorization, not a client-supplied flag.
  if (!canAccess(actor, { action: 'cooperative:manage', target: { kind: 'cooperative', id: cooperativeId } }) ||
      !producerId || !consent?.active || consent.producerId !== producerId || consent.cooperativeId !== cooperativeId) {
    throw new Error('HTX chưa được người sản xuất cho phép nhập hộ.');
  }
  return { producerId, cooperativeId, productionSite: normalizeSite(site), status: 'pending' };
}

export function confirmCooperativeDraft(
  actor: Grant | null,
  draft: CooperativeDraft,
): { profile: ProducerProfile; draft: CooperativeDraft } {
  if (draft.status !== 'pending') throw new Error('Bản nháp không còn chờ xác nhận.');
  const profile = declareProductionSite(actor, draft.producerId, draft.productionSite);
  return { profile, draft: { ...draft, status: 'confirmed' } };
}
