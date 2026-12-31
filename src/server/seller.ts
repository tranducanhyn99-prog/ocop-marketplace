import { savePhoto } from './product-images';
import { mkdir, writeFile } from 'node:fs/promises';
import { eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { validProvince } from './provinces';
import { users, applications } from './schema';
import { requireThat, type DB } from './account';
export const kinds = ['HTX', 'Hộ kinh doanh', 'Cơ sở sản xuất', 'Doanh nghiệp'] as const;
export const fields = {
  name: 'Tên chủ thể',
  registration: 'Mã đăng ký hoạt động',
  agent: 'Người đại diện',
  place: 'Địa chỉ sản xuất',
  bank: 'Tài khoản nhận tiền',
  members: 'Danh sách thành viên (HTX)',
};
export const attachments = { photo: 'Ảnh cơ sở', origin: 'Hồ sơ nguồn gốc' };
export async function latest(db: DB, id: string) {
  return (
    await db
      .select()
      .from(applications)
      .where(eq(applications.owner, id))
      .orderBy(desc(applications.id))
      .limit(1)
  )[0];
}
export async function apply(
  db: DB,
  id: string,
  input: Record<string, string>,
  send: boolean,
  uploads?: FormData,
) {
  const parsed = z.record(z.string(), z.string().trim().max(1000)).safeParse(input);
  requireThat(parsed.success, 'Mỗi mục tối đa 1000 ký tự.');
  const profile = parsed.data;
  if (profile.province) requireThat(validProvince(profile.province), 'Mã tỉnh/thành không hợp lệ.');
  if (send) {
    requireThat(
      z.enum(kinds).safeParse(profile.kind).success && profile.direct === 'yes',
      'Chỉ nhận bốn nhóm trực tiếp sản xuất.',
    );
    for (const [k, label] of Object.entries(fields))
      if (k !== 'members' || profile.kind === 'HTX') requireThat(profile[k], 'Cần bổ sung ' + label);
  }
  return db.transaction(async (tx) => {
    await tx.select().from(users).where(eq(users.id, id)).for('update');
    const prev = await latest(tx, id);
    requireThat(!['pending', 'appeal'].includes(prev?.state), 'Hồ sơ đang được xét duyệt.');
    const files = { ...prev?.files };
    for (const [k, label] of Object.entries(attachments)) {
      const file = uploads?.get(k);
      if (file instanceof File && file.size) {
        requireThat(
          file.size <= 400000 &&
            (k === 'photo' ? ['image/png', 'image/jpeg'] : ['application/pdf', 'text/plain']).includes(
              file.type,
            ),
          'Kiểm tra định dạng và giới hạn 400 KB mỗi tệp.',
        );
        const key = crypto.randomUUID();
        await mkdir('.mv-private/files', { recursive: true, mode: 0o700 });
        await writeFile('.mv-private/files/' + key, Buffer.from(await file.arrayBuffer()), {
          mode: 0o600,
        });
        files[k] = { key, size: file.size, type: file.type };
      }
      if (send) requireThat(files[k], 'Cần bổ sung ' + label);
    }
    const cover = uploads?.get('cover');
    profile.publicPhoto = await savePhoto(cover instanceof File ? cover : undefined) ??
      (profile.publicPhoto==='keep' ? prev?.profile.publicPhoto ?? '' : profile.publicPhoto==='hills' ? 'hills' : '');
    return (
      await tx
        .insert(applications)
        .values({ owner: id, profile, files, state: send ? 'pending' : 'draft' })
        .returning()
    )[0];
  });
}
export async function documentFor(db: DB, user: string, id: number, kind: string) {
  if (!Object.hasOwn(attachments, kind)) return;
  const [a] = await db.select().from(applications).where(eq(applications.id, id));
  if (!a) return;
  if (a.owner === user) return a.files[kind];
  const [u] = await db.select().from(users).where(eq(users.id, user));
  if (
    (a.state === 'pending' && u?.platform === 'Moderator') ||
    (a.state === 'appeal' && u?.platform === 'Admin')
  )
    return a.files[kind];
}
