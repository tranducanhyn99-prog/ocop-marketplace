import { mkdir, writeFile } from 'node:fs/promises';
import { eq, and, gt, lte } from 'drizzle-orm';
import type { DB } from './account';
import { productCertificates as certs, products, shops, users } from './schema';
import { renewal } from './certification';

// P0 uses the same private mock mailbox as registration. Exclusive creation
// is the delivery itself, including when two daily invocations overlap.
export async function sendReminders(db: DB, now = new Date()) {
  const rows = await db
    .select({ cert: certs, email: users.email })
    .from(certs)
    .innerJoin(products, eq(products.id, certs.product))
    .innerJoin(shops, eq(shops.id, products.shop))
    .innerJoin(users, eq(users.id, shops.owner))
    .where(
      and(
        eq(certs.superseded, false),
        eq(certs.revoked, false),
        lte(certs.startsAt, now),
        gt(certs.expiresAt, now),
        lte(certs.expiresAt, new Date(+now + 90 * 86400000)),
      ),
    );
  await mkdir('.mv-private/mail', { recursive: true, mode: 0o700 });
  const sent: string[] = [];
  for (const { cert, email } of rows) {
    const days = renewal(cert.expiresAt, now);
    try {
      await writeFile(
        '.mv-private/mail/ocop-' + cert.id + '-' + days + '.txt',
        [
          email,
          'Thông báo giả lập · Gia hạn OCOP',
          cert.certificate,
          'Mốc ' +
            days +
            ' ngày. Hạn cuối ' +
            new Date(+cert.expiresAt - 1).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
          '/ho-so-ocop',
        ].join('\n'),
        { flag: 'wx', mode: 0o600 },
      );
      sent.push(cert.id);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    }
  }
  return sent;
}
