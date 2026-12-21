import { connectDb } from '../src/server/db';
import { loadDatabaseEnv } from './database-env';
import { sweepOrders } from '../src/server/dispatch';
async function main() {
  loadDatabaseEnv();
  const { db, close } = connectDb();
  try {
    console.log('Đã kiểm tra', await sweepOrders(db), 'đơn mô phỏng');
  } finally {
    await close();
  }
}
main().catch(() => {
  console.error('Không quét được đơn');
  process.exitCode = 1;
});
