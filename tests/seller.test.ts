import { it, expect } from 'vitest';
import { db, email } from './fixture';
import { apply, documentFor } from '../src/server/seller';
import { files, buyer, sample } from './fixture';
it('allows drafts and protects files by owner', async () => {
  const u = await buyer(email()),
    other = await buyer(email());
  const draft = await apply(db, u.id, {}, false);
  await expect(apply(db, u.id, sample(), true, new FormData())).rejects.toThrow(/Cần bổ sung/);
  await expect(apply(db, u.id, { ...sample(), members: '' }, true)).rejects.toThrow();
  await expect(apply(db, u.id, { ...sample(), kind: 'Đại lý' }, true)).rejects.toThrow();
  const row = await apply(db, u.id, sample(), true, files());
  expect(row.state).toBe('pending');
  expect(draft.state).toBe('draft');
  expect(await documentFor(db, other.id, row.id, 'origin')).toBeUndefined();
  expect(await documentFor(db, u.id, row.id, 'origin')).toBeTruthy();
});
