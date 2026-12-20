import { completeDeliveredOrders } from '../src/server/after-sales';
import { closeSettlement } from '../src/server/finance';
import { connectDb } from '../src/server/db';
import { loadDatabaseEnv } from './database-env';

async function main() {
  loadDatabaseEnv();
  const connection = connectDb();
  try {
    if (process.argv[2] === 'complete') console.log(`Đã tự hoàn thành ${await completeDeliveredOrders(connection.db)} đơn.`);
    else console.log(`Đã đối soát mô phỏng ${ (await closeSettlement(connection.db)).length } gian hàng cho kỳ thứ Hai.`);
  } finally { await connection.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
