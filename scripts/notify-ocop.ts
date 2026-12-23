import { sendReminders } from '../src/server/reminders';
import { connectDb } from '../src/server/db';
import { loadDatabaseEnv } from './database-env';
async function main() {
  loadDatabaseEnv();
  const { db, close } = connectDb();
  try {
    console.log('Số thư nhắc OCOP giả lập mới', (await sendReminders(db)).length);
  } finally {
    await close();
  }
}
main().catch(() => {
  console.error('Không thể gửi thông báo OCOP.');
  process.exitCode = 1;
});
