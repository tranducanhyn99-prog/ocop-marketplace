export const reservedStatuses = ['held_cod','held_online','allocated'];

export type Lot = { id: string; quantity: number; receivedAt: Date; expiresAt: Date | null; isolated: boolean };

export type AllocationSnapshot = { reservationId: string; lotId: string; quantity: number; state: 'held' | 'allocated' | 'released'; revision: number };

// A hold becoming an allocation is one reservation, not another deduction.
export function subtractReservations(lots: Lot[], snapshots: AllocationSnapshot[]): Lot[] {
  const latest = new Map<string, AllocationSnapshot>();
  for (const row of snapshots) {
    if (!Number.isSafeInteger(row.quantity) || row.quantity < 0 || !Number.isSafeInteger(row.revision) || row.revision < 0) {
      throw new RangeError('Bản ghi giữ tồn không hợp lệ.');
    }
    const previous = latest.get(row.reservationId);
    if (previous?.revision === row.revision && (previous.lotId !== row.lotId || previous.quantity !== row.quantity || previous.state !== row.state)) {
      throw new RangeError('Cùng phiên bản giữ tồn có dữ liệu khác nhau.');
    }
    if (!previous || previous.revision < row.revision) latest.set(row.reservationId, row);
  }
  const reserved = new Map<string, number>();
  for (const row of latest.values()) if (row.state !== 'released') reserved.set(row.lotId, (reserved.get(row.lotId) ?? 0) + row.quantity);
  return lots.map((lot) => ({ ...lot, quantity: Math.max(0, lot.quantity - (reserved.get(lot.id) ?? 0)) }));
}

// Read-only proposal for one SKU/shop. Checkout must recheck inside a transaction.
export function planLots(lots: Lot[], quantity: number, deliveryAt: Date, minimumRemainingMs = 0) {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || !Number.isFinite(deliveryAt.getTime()) ||
      !Number.isSafeInteger(minimumRemainingMs) || minimumRemainingMs < 0) throw new RangeError('Thông số đề xuất lô không hợp lệ.');
  const deadline = deliveryAt.getTime() + minimumRemainingMs;
  const expiry = (lot: Lot) => lot.expiresAt?.getTime() ?? Infinity;
  const eligible = lots.filter((lot) => !lot.isolated && Number.isSafeInteger(lot.quantity) && lot.quantity > 0 && expiry(lot) > deadline)
    .sort((a, b) => (expiry(a) === expiry(b) ? 0 : expiry(a) - expiry(b)) || a.receivedAt.getTime() - b.receivedAt.getTime() || a.id.localeCompare(b.id));
  let missing = quantity;
  const proposal: { id: string; quantity: number }[] = [];
  for (const lot of eligible) {
    if (!missing) break;
    const take = Math.min(missing, lot.quantity);
    proposal.push({ id: lot.id, quantity: take });
    missing -= take;
  }
  return { available: eligible.reduce((total, lot) => total + lot.quantity, 0), missing, proposal };
}
