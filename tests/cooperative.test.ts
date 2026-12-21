import { sql } from 'drizzle-orm';
import { expect, it } from 'vitest';
import type { Grant } from '../src/server/authorization';
import { changeCooperative, phase3Data } from '../src/server/cooperative';
import { applications, shops, users } from '../src/server/schema';
import { buyer, db, email } from './fixture';

async function actors() {
  const [producer] = await db.insert(users).values({ email: email(), verified: true, producer: true }).returning();
  const producerGrant: Grant = { role: 'Producer', scope: { kind: 'self', id: producer.id } };
  async function cooperative(province: string) {
    const { id: owner } = await buyer(email());
    const [app] = await db.insert(applications).values({ owner, state: 'approved', files: {}, profile: { kind: 'HTX', province } }).returning();
    const [shop] = await db.insert(shops).values({ owner, application: app.id, registration: crypto.randomUUID() }).returning();
    const grant: Grant = { role: 'CooperativeManager', scope: { kind: 'cooperative', id: shop.id } };
    return { id: shop.id, grant };
  }
  const htx = await cooperative('46');
  await changeCooperative(db, producerGrant, { action: 'site', province: '46', address: 'Vườn cũ ở Huế' });
  await changeCooperative(db, producerGrant, { action: 'invite', cooperative: htx.id });
  const { rows } = await phase3Data(db, producerGrant);
  return { producer, producerGrant, htx, cooperative, membershipId: rows[0].id };
}

it.each(['site', 'confirm'])('keeps an active Huế membership in province on %s', async (write) => {
  const { producer, producerGrant, htx, cooperative, membershipId } = await actors();
  await changeCooperative(db, htx.grant, { action: 'accept', id: membershipId });
  async function prepare(province: string, address: string): Promise<Record<string, string>> {
    if (write === 'site') return { action: 'site', province, address };
    // A draft from another HTX must still be checked against the active HTX in Huế.
    const other = await cooperative('48');
    await changeCooperative(db, producerGrant, { action: 'allow', cooperative: other.id });
    await changeCooperative(db, other.grant, { action: 'draft', producer: producer.id, province, address });
    const { rows } = await phase3Data(db, producerGrant);
    return { action: 'confirm', id: rows.find((row) => row.kind === 'draft' && row.cooperative === other.id)!.id };
  }
  const move = await prepare('48', 'Vườn mới ở Đà Nẵng');
  await expect(changeCooperative(db, producerGrant, move)).rejects.toThrow('Kết thúc liên kết HTX');
  const rejected = await phase3Data(db, producerGrant);
  expect(rejected.site).toMatchObject({ province: '46', address: 'Vườn cũ ở Huế' });
  if (move.action === 'confirm') expect(rejected.rows.find((row) => row.id === move.id)?.status).toBe('pending');

  const sameProvince = await prepare('46', 'Vườn mới ở Huế');
  await changeCooperative(db, producerGrant, sameProvince);
  const updated = await phase3Data(db, producerGrant);
  expect(updated.site).toMatchObject({ province: '46', address: 'Vườn mới ở Huế' });
  expect(updated.rows.find((row) => row.id === membershipId)?.status).toBe('active');
  if (sameProvince.action === 'confirm') expect(updated.rows.find((row) => row.id === sameProvince.id)?.status).toBe('confirmed');

  await changeCooperative(db, producerGrant, { action: 'leave', id: membershipId });
  await changeCooperative(db, producerGrant, move);
  expect((await phase3Data(db, producerGrant)).site).toMatchObject({ province: '48', address: 'Vườn mới ở Đà Nẵng' });
});

it('serializes the production-site move behind membership activation for the same Producer', async () => {
  const { producerGrant, htx, membershipId } = await actors();
  let move!: Promise<PromiseSettledResult<void>[]>;
  await db.transaction(async (tx) => {
    await changeCooperative(tx, htx.grant, { action: 'accept', id: membershipId });
    // Hold the uncommitted activation until PostgreSQL confirms the competing write is waiting.
    move = Promise.allSettled([changeCooperative(db, producerGrant, { action: 'site', province: '48', address: 'Vườn mới' })]);
    await expect.poll(async () => {
      const { rows } = await tx.execute<{ blocked: boolean }>(sql`select exists (
        select 1 from pg_locks where not granted and pg_backend_pid() = any(pg_blocking_pids(pid))
      ) as blocked`);
      return rows[0].blocked;
    }).toBe(true);
  });
  expect(await move).toMatchObject([{ status: 'rejected', reason: expect.objectContaining({ message: expect.stringContaining('Kết thúc liên kết HTX') }) }]);
  const { rows, site } = await phase3Data(db, producerGrant);
  expect(rows.find((row) => row.id === membershipId)?.status).toBe('active');
  expect(site?.province).toBe('46');
});
