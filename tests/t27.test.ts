import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { addStep, confirmStep, publicSteps } from '../src/server/production';
it('requires confirmation, hides private steps and scopes producer', async () => {
  const s = await item(),
    other = await item();
  const form = {
    lot: s.lot.id,
    day: '2025-03-10',
    description: 'Đóng gói',
    region: 'Huế',
    alias: 'Vườn xanh',
    visible: '1',
  };
  await expect(addStep(db, other.producer, other.owner.id, form, 'secret')).rejects.toThrow();
  const entry = await addStep(db, s.manager, s.owner.id, form, 'secret');
  expect(await publicSteps(db, s.lot.id)).toEqual([]);
  await expect(confirmStep(db, other.producer, entry.id, true)).rejects.toThrow();
  await confirmStep(db, s.producer, entry.id, true);
  await addStep(db, s.producer, s.owner.id, { ...form, visible: '', description: 'Riêng' }, 'secret');
  const rows = await publicSteps(db, s.lot.id);
  expect(rows).toHaveLength(1);
  expect(JSON.stringify(rows)).not.toContain('secret');
});
