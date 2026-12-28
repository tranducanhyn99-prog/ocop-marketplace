import { completeDeliveredOrders, completeRefund } from '../../src/server/after-sales';
import { orderTick } from '../../src/server/dispatch';
import { closeSettlement } from '../../src/server/finance';
import { connectDb } from '../../src/server/db';

async function main() {
  const [action, shop, refund, actor] = process.argv.slice(2);
  const connection = connectDb();
  try {
    if (action === 'refund') await completeRefund(connection.db,shop,refund,actor,'DEMO-RESTART');
    else if (action === 'payout') await closeSettlement(connection.db,new Date(actor));
    else if (action === 'tick') await orderTick(connection.db,shop,new Date(refund));
    else if (action === 'complete') await completeDeliveredOrders(connection.db,new Date(shop));
    else throw new Error('Unknown action');
  } finally { await connection.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
