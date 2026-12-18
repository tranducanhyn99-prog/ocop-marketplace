import { describe, expect, it } from 'vitest';
import { confirmCooperativeDraft, createCooperativeDraft, declareProductionSite } from '../src/server/producer-profile';
import type { Grant } from '../src/server/authorization';

const producer: Grant = { role: 'Producer', scope: { kind: 'self', id: 'producer-a' } };
const otherProducer: Grant = { role: 'Producer', scope: { kind: 'self', id: 'producer-b' } };
const manager: Grant = { role: 'CooperativeManager', scope: { kind: 'cooperative', id: 'htx-x' } };
const consent = { producerId: 'producer-a', cooperativeId: 'htx-x', active: true };
const oldSite = { provinceCode: '01', address: 'Cơ sở cũ' };
const newSite = { provinceCode: '24', address: 'Cơ sở mới' };

it('lets a Producer declare a production site without a shop', () => {
  expect(declareProductionSite(producer, 'producer-a', oldSite)).toEqual({
    producerId: 'producer-a', productionSite: oldSite,
  });
  expect(() => declareProductionSite(otherProducer, 'producer-a', newSite)).toThrow();
  expect(() => declareProductionSite(producer, 'producer-a', { ...newSite, provinceCode: ' ' })).toThrow();
});

it('stores production-site fields only, not delivery-address fields', () => {
  const untrustedInput = { ...newSite, deliveryAddress: 'Địa chỉ giao hàng' };
  expect(declareProductionSite(producer, 'producer-a', untrustedInput).productionSite).toEqual(newSite);
});

describe('cooperative draft', () => {
  it('requires explicit current consent for the exact producer/cooperative pair', () => {
    expect(() => createCooperativeDraft(manager, 'htx-y', 'producer-a', newSite, consent)).toThrow();
    expect(() => createCooperativeDraft(manager, 'htx-x', 'producer-b', newSite, consent)).toThrow();
    expect(() => createCooperativeDraft(manager, 'htx-x', 'producer-a', newSite, null)).toThrow();
    expect(() => createCooperativeDraft(manager, 'htx-x', 'producer-a', newSite, { ...consent, active: false })).toThrow();
    expect(() => createCooperativeDraft(manager, 'htx-x', 'producer-a', newSite, { ...consent, cooperativeId: 'htx-y' })).toThrow();
  });

  it('creates a pending draft before membership without overwriting the official profile', () => {
    const profile = declareProductionSite(producer, 'producer-a', oldSite);
    const draft = createCooperativeDraft(manager, 'htx-x', 'producer-a', newSite, consent);
    expect(draft).toEqual({ producerId: 'producer-a', cooperativeId: 'htx-x', productionSite: newSite, status: 'pending' });
    expect(profile.productionSite).toEqual(oldSite);
  });

  it('lets only the Producer confirm, and does not confirm the same draft twice', () => {
    const draft = createCooperativeDraft(manager, 'htx-x', 'producer-a', newSite, consent);
    expect(() => confirmCooperativeDraft(manager, draft)).toThrow();
    expect(() => confirmCooperativeDraft(otherProducer, draft)).toThrow();
    const result = confirmCooperativeDraft(producer, draft);
    expect(result.profile).toEqual({ producerId: 'producer-a', productionSite: newSite });
    expect(result.draft.status).toBe('confirmed');
    expect(() => confirmCooperativeDraft(producer, result.draft)).toThrow();
  });
});
