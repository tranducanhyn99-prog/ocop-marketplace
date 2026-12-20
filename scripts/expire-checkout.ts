import { expireCheckout } from '../src/server/checkout';
import { connectDb } from '../src/server/db';
import { loadDatabaseEnv } from './database-env';

async function main() {
  loadDatabaseEnv();
  const connection = connectDb();
  try { console.log(`Đã giải phóng tồn của ${await expireCheckout(connection.db)} đơn trực tuyến hết hạn.`); }
  finally { await connection.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
