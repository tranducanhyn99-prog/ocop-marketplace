import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { connectDb } from '../src/server/db';
import { readinessChecks } from '../src/server/schema';
import { readinessFixture } from './readiness-fixture';

function reset(overrides: Record<string, string> = {}) {
  const result = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/demo-reset.ts'], {
    env: { ...process.env, ...overrides }, encoding: 'utf8',
  });
  if (result.error) throw result.error;
  assert.notEqual(result.status, null);
  return result.status;
}

async function main() {
  assert.equal(reset({ APP_ENV: 'development' }), 1);
  assert.equal(reset({ POSTGRES_DB: 'mienviet_test' }), 1);
  assert.equal(reset({ DATABASE_URL: 'postgresql://localhost:55434/mienviet_test' }), 1);
  // A successful guarded reset establishes that subsequent writes target the demo DB.
  assert.equal(reset(), 0);
  const { db, close } = connectDb();
  try {
    await db.update(readinessChecks).set({ message: 'Bản ghi đã thay đổi' });
    assert.equal(reset(), 0);
    assert.deepEqual(await db.select().from(readinessChecks), [readinessFixture]);
    assert.equal(reset(), 0);
    assert.deepEqual(await db.select().from(readinessChecks), [readinessFixture]);
    console.log('Đạt: khôi phục bản ghi, reset lặp, từ chối ba cấu hình ngoài demo.');
  } finally {
    await close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
