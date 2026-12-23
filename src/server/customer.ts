import { randomInt } from 'node:crypto';
import { compare, hash } from 'bcryptjs';
import { and, asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { validProvince } from './provinces';
import { requireThat, type DB } from './account';
import { customerAddresses as addresses, phoneChecks, users } from './schema';

export const categories = ['Nhà riêng', 'Văn phòng', 'Khác'];
export const listAddresses = (db: DB, owner: string) => db.select().from(addresses)
  .where(eq(addresses.owner, owner)).orderBy(asc(addresses.id));

export async function editAddress(db: DB, owner: string, input: {
  id: string; action: string; category: string; address: string; province: string;
}) {
  await db.transaction(async (tx) => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, owner)).for('update');
    if (input.action === 'add' || input.action === 'edit') {
      const address = input.address.trim();
      requireThat(address.length > 0 && address.length <= 500 && categories.includes(input.category) && validProvince(input.province), 'Cần địa chỉ và tỉnh/thành hợp lệ.');
      if (input.action === 'add') {
        const rows = await listAddresses(tx, owner);
        await tx.insert(addresses).values({ owner, address, category: input.category, province:input.province, isDefault: !rows.length });
        return;
      }
    }
    requireThat(z.uuid().safeParse(input.id).success, 'Không tìm thấy địa chỉ.');
    const where = and(eq(addresses.owner, owner), eq(addresses.id, input.id));
    const [row] = await tx.select().from(addresses).where(where);
    requireThat(row, 'Không tìm thấy địa chỉ.');
    if (input.action === 'edit') {
      await tx.update(addresses).set({ address: input.address.trim(), category: input.category, province:input.province }).where(where);
    } else if (input.action === 'default') {
      await tx.update(addresses).set({ isDefault: false }).where(eq(addresses.owner, owner));
      await tx.update(addresses).set({ isDefault: true }).where(where);
    } else if (input.action === 'remove') {
      await tx.delete(addresses).where(where);
      if (row.isDefault) {
        const [first] = await listAddresses(tx, owner);
        if (first) await tx.update(addresses).set({ isDefault: true }).where(and(eq(addresses.owner, owner), eq(addresses.id, first.id)));
      }
    } else requireThat(false);
  });
}

export async function requestPhoneCode(db: DB, owner: string, input: string) {
  const phone = input.trim().replace(/^\+84/, '0');
  requireThat(/^0[35789]\d{8}$/.test(phone), 'Số điện thoại không hợp lệ.');
  const code = String(randomInt(100000, 1000000));
  const fields = { phone, codeHash: await hash(code, 10), expires: new Date(Date.now() + 5 * 60_000), verifiedAt: null };
  await db.insert(phoneChecks).values({ owner, ...fields }).onConflictDoUpdate({ target: phoneChecks.owner, set: fields });
  return code;
}

export async function verifyPhoneCode(db: DB, owner: string, code: string) {
  return db.transaction(async (tx) => {
    const where = eq(phoneChecks.owner, owner);
    const [row] = await tx.select().from(phoneChecks).where(where).for('update');
    if (!row?.codeHash || !row.expires) return false;
    const valid = row.expires.getTime() > Date.now() && /^\d{6}$/.test(code) && await compare(code, row.codeHash);
    // Each issued demo code allows one attempt; a new attempt needs a new code.
    await tx.update(phoneChecks).set({ codeHash: null, expires: null, verifiedAt: valid ? new Date() : null }).where(where);
    return valid;
  });
}

export async function phoneState(db: DB, owner: string) {
  const [row] = await db.select({ phone: phoneChecks.phone, verifiedAt: phoneChecks.verifiedAt })
    .from(phoneChecks).where(eq(phoneChecks.owner, owner));
  return row;
}
