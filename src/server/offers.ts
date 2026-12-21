import type { DB } from './account';
import { checkoutLotBalances } from './checkout';
import { quoteDelivery } from './delivery';
import { planLots } from './lot-planning';
export async function offer(
  db: DB,
  sku: { id: string; shop: string },
  province: string,
  service: string,
  quantity: number,
) {
  const lots = await checkoutLotBalances(db, sku.id);
  const quote = province ? await quoteDelivery(db, sku.shop, sku.id, province, service, quantity, lots) : null;
  const plan = quote?.ok ? quote.proposal : planLots(lots, quantity, new Date());
  const first = lots.find((x) => x.id === plan.proposal[0]?.id);
  return {
    available: plan.available,
    expiry: first?.expiresAt,
    lot: first?.id,
    fee: quote?.ok && !plan.missing ? quote.fee : null,
    eta: quote?.ok ? quote.eta : null,
    error: quote && !quote.ok ? quote.reason : plan.missing ? 'Không đủ tồn đáp ứng số lượng và hạn dùng.' : '',
  };
}
