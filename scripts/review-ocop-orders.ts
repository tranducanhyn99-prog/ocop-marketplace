import { reviewOcopOrders } from '../src/server/after-sales';
import { connectDb } from '../src/server/db';
import { loadDatabaseEnv } from './database-env';

async function main() {
  loadDatabaseEnv();
  const connection = connectDb();
  try { console.log(`Đã rà OCOP cho ${await reviewOcopOrders(connection.db)} đơn cần theo dõi.`); }
  finally { await connection.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
