import { it, expect } from 'vitest';
import { db } from './fixture';
import { item } from './catalog-fixture';
import { interact, saved, questions } from '../src/server/social';
it('deduplicates favourites, isolates lists and lets only the right seller answer', async () => {
  const a = await item(),
    b = await item();
  const act = (action: string) =>
    interact(db, a.customer, a.owner.id, { action, id: a.product.id, body: 'Còn hàng?' });
  await Promise.all([act('save'), act('save')]);
  expect((await saved(db, a.owner.id)).products).toHaveLength(1);
  expect((await saved(db, b.owner.id)).products).toHaveLength(0);
  await act('unsave');
  expect((await saved(db, a.owner.id)).products).toHaveLength(0);
  await act('ask');
  const [q] = await questions(db, a.product.id);
  const answer = { action: 'reply', id: q.id, body: 'Có' };
  await expect(interact(db, b.seller, b.owner.id, answer)).rejects.toThrow();
  await interact(db, a.seller, a.owner.id, answer);
  expect((await questions(db, a.product.id))[0].answer).toBe('Có');
});
