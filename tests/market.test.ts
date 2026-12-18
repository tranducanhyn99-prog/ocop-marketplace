import { expect, it } from 'vitest';
import { deliveries, sampleProducts } from '../src/market/catalog';
import { transition } from '../src/market/workflow';

it('separates fresh and standard shipments and collects COD per order', () => {
  const orders = deliveries(sampleProducts, { dau: 2, coffee: 1, mat: 1 }, true);
  expect(orders.map((order) => order.total)).toEqual([230000, 320000]);
  expect(orders.every((order) => order.allowed)).toBe(true);
});

it('blocks only the fresh shipment outside the delivery area', () => {
  const orders = deliveries(sampleProducts, { dau: 2, coffee: 1 }, false);
  expect(orders.map((order) => order.allowed)).toEqual([false, true]);
});

it('requires member consent and an actionable correction reason', () => {
  const pending = transition({ status: 'draft' }, { type: 'submit', title: 'Dâu tây' });
  expect(transition(pending, { type: 'approve' })).toBe(pending);
  const queued = transition(pending, { type: 'confirm' });
  expect(transition(queued, { type: 'return', reason: ' ' })).toBe(queued);
  const returned = transition(queued, { type: 'return', reason: 'Bổ sung vùng trồng' });
  expect(returned.status).toBe('returned');
  expect(returned.reason).toBe('Bổ sung vùng trồng');
  expect(transition(queued, { type: 'approve' }).status).toBe('approved');
});
