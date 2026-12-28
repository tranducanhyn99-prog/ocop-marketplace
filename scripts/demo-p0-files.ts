import { constants } from 'node:fs';
import { lstat, mkdir, open, readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const demoDocument = {
  key: 'mienviet-p0-demo-origin.txt',
  content: 'Hồ sơ nguồn gốc giả lập Miền Việt P0. Không phải giấy tờ thật.\n',
};

// Only a fixed, identifiable file is managed; unrelated private data is never removed.
export async function resetDemoFiles(root: string) {
  let directory = root;
  for (const component of ['.mv-private', 'files']) {
    directory = join(directory, component);
    try { await mkdir(directory, { mode: 0o700 }); } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    }
    const entry = await lstat(directory);
    if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error('Thư mục tệp demo không an toàn.');
  }
  const path = join(directory, demoDocument.key);
  try {
    const handle = await open(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
    try { await handle.writeFile(demoDocument.content); } finally { await handle.close(); }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
    const entry = await lstat(path);
    if (!entry.isFile() || entry.isSymbolicLink() || await readFile(path, 'utf8') !== demoDocument.content) {
      throw new Error('Tệp demo đã tồn tại và không thể xác minh an toàn.');
    }
  }
}
