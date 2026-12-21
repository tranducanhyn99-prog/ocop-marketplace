import { db, buyer, email } from './fixture';
import { item } from './catalog-fixture';
import { customerAddresses, deliveryRoutes, phoneChecks } from '../src/server/schema';
import { checkoutPreview, confirmCheckout, listCheckouts, receiveDemoPayment } from '../src/server/checkout';
export async function placed(fresh = true, paid = false, quantity = 2) {
  const s = await item({ shippingClass: fresh ? 'fresh' : 'regular' });
  const customer = await buyer(email());
  const [address] = await db
    .insert(customerAddresses)
    .values({ owner: customer.id, address: 'Mẫu', category: 'Nhà riêng', province: '46' })
    .returning();
  await db.insert(phoneChecks).values({ owner: customer.id, phone: '0900000000', verifiedAt: new Date() });
  await db
    .insert(deliveryRoutes)
    .values({ shop: s.shop.id, province: '46', service: 'standard', hours: 4, feePerKg: 0, baseFee: 0 });
  const input = {
    address: address.id,
    province: '46',
    service: 'standard' as const,
    lines: [{ sku: s.sku.id, quantity }],
  };
  const plan = await checkoutPreview(db, customer.id, input);
  const start = new Date();
  await confirmCheckout(
    db,
    customer.id,
    {
      ...input,
      accepted: plan.revision,
      key: crypto.randomUUID(),
      methods: { [plan.groups[0].key]: paid ? 'vietqr' : 'cod' },
    },
    start,
  );
  const [batch] = await listCheckouts(db, customer.id);
  const pay = batch.payments[0];
  if (paid) await receiveDemoPayment(db, customer.id, pay.id, pay.id, pay.amount, start);
  return {
    ...s,
    customer,
    start,
    id: batch.orders[0].id,
    at: (hours: number) => new Date(+start + hours * 3600000),
    current: async () => (await listCheckouts(db, customer.id))[0].orders[0],
  };
}
