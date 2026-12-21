import { it, expect } from 'vitest';
import { buyer, db, email } from './fixture';
import { categories, editCategory } from '../src/server/categories';
it('keeps three levels, rejects cycles, hides descendants and moderates suggestions', async () => {
  const user = await buyer(email()),
    name = crypto.randomUUID();
  const admin = { role: 'Admin', scope: { kind: 'platform' } } as const;
  const seller = { role: 'Seller', scope: { kind: 'shop', id: crypto.randomUUID() } } as const;
  const edit = (input: Record<string, string>) => editCategory(db, admin, user.id, input);
  const root = (await categories(db)).find((r) => r.name === 'Nông sản')!;
  await expect(editCategory(db, seller, user.id, { name, action: 'add' })).rejects.toThrow();
  await editCategory(db, seller, user.id, { name, action: 'suggest', parent: root.id });
  const suggested = (await categories(db, true)).find((r) => r.name === name)!;
  expect((await categories(db)).some((r) => r.name === name)).toBe(false);
  await edit({ id: suggested.id, name, parent: root.id, action: 'save' });
  await edit({ name: name + 'b', parent: suggested.id, action: 'add' });
  const leaf = (await categories(db)).find((r) => r.name === name + 'b')!;
  await expect(edit({ name: name + 'c', parent: leaf.id, action: 'add' })).rejects.toThrow();
  await expect(edit({ id: suggested.id, name, parent: leaf.id, action: 'save' })).rejects.toThrow();
  await edit({ id: suggested.id, name, action: 'save', hidden: '1' });
  expect((await categories(db)).some((r) => r.id === leaf.id)).toBe(false);
});
