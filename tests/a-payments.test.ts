import { it, expect } from 'vitest';
import { db } from './fixture';
import { placed } from './placed';
import { customerAddresses } from '../src/server/schema';
import { eq } from 'drizzle-orm';
import { checkoutPreview, confirmCheckout, listCheckouts, receiveDemoPayment } from '../src/server/checkout';
it('isolates COD, VietQR and a failed VNPAY simulation across the same checkout', async () => {
  const [a, b, c] = await Promise.all([placed(), placed(), placed()]);
  const [addr] = await db.select().from(customerAddresses).where(eq(customerAddresses.owner, a.customer.id));
  const input = {
    address: addr.id,
    province: '46',
    service: 'standard' as const,
    lines: [a, b, c].map(({ sku }) => ({ sku: sku.id, quantity: 1 })),
  };
  const plan = await checkoutPreview(db, a.customer.id, input);
  expect(plan.groups).toHaveLength(3);
  const methods = Object.fromEntries(
    plan.groups.map((g, i) => [g.key, (['cod', 'vietqr', 'sandbox'] as const)[i]]),
  );
  await confirmCheckout(db, a.customer.id, {
    ...input,
    methods,
    accepted: plan.revision,
    key: crypto.randomUUID(),
  });
  const batch = async () => (await listCheckouts(db, a.customer.id)).find((x) => x.orders.length === 3)!;
  const { payments } = await batch();
  expect(payments).toHaveLength(2);
  const qr = payments.find((p) => p.method === 'vietqr')!,
    sandbox = payments.find((p) => p.method === 'sandbox')!;
  expect(qr.id).not.toBe(sandbox.id);
  await receiveDemoPayment(db, a.customer.id, qr.id, qr.id, qr.amount);
  await expect(
    receiveDemoPayment(db, a.customer.id, sandbox.id, sandbox.id, sandbox.amount + 1),
  ).rejects.toThrow();
  expect((await batch()).orders.map((o) => o.status).sort()).toEqual(['allocated', 'held_cod', 'held_online']);
});
