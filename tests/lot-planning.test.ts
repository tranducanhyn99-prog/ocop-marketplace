import { expect, it } from 'vitest';
import { planLots, subtractReservations, type AllocationSnapshot } from '../src/server/lot-planning';

it('filters by delivery and isolation before applying FEFO and stable ties', () => {
  const row = (id: string, expiry: number, received: number, isolated = false) => ({ id, quantity: 2, expiresAt: new Date(expiry), receivedAt: new Date(received), isolated });
  const rows = [row('Z', 220, 1), row('B', 200, 2), row('A', 200, 2), row('expired', 110, 0), row('isolated', 180, 0, true)];
  expect(planLots(rows, 3, new Date(100), 10)).toEqual({ available: 6, missing: 0, proposal: [{ id: 'A', quantity: 2 }, { id: 'B', quantity: 1 }] });
  expect(planLots(rows, 8, new Date(100), 10).missing).toBe(2);
  expect(rows[0].quantity).toBe(2);
});

it('counts a hold promoted to an allocation once through replay and releases only the current reservation', () => {
  const lot = { id: 'A', quantity: 10, expiresAt: null, receivedAt: new Date(0), isolated: false };
  const hold: AllocationSnapshot = { reservationId: 'order-1/line-1', revision: 1, lotId: 'A', quantity: 4, state: 'held' };
  const allocated: AllocationSnapshot = { ...hold, revision: 2, state: 'allocated' };
  const anotherHold: AllocationSnapshot = { ...hold, reservationId: 'order-2/line-1', quantity: 2 };
  const snapshots = [allocated, hold, allocated, anotherHold];
  expect(planLots(subtractReservations([lot], snapshots), 5, new Date(1))).toEqual({ available: 4, missing: 1, proposal: [{ id: 'A', quantity: 4 }] });
  const released: AllocationSnapshot = { ...allocated, revision: 3, state: 'released' };
  expect(subtractReservations([lot], [released, ...snapshots])[0].quantity).toBe(8);
  expect(lot.quantity).toBe(10);
});
