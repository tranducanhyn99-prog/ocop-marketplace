import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { requireThat } from './account';

const directory = '.mv-private/cases';
export async function writeCaseEvidence(file:File) {
  requireThat(file.size > 0 && file.size <= 512_000,'Bằng chứng tối đa 500 KB.');
  const data = Buffer.from(await file.arrayBuffer());
  const png = data.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg = data.subarray(0,3).equals(Buffer.from([255,216,255]));
  requireThat(png || jpeg,'Chỉ nhận ảnh JPEG hoặc PNG.');
  const key = crypto.randomUUID();
  await mkdir(directory,{recursive:true,mode:0o700});
  await writeFile(`${directory}/${key}`,data,{flag:'wx',mode:0o600});
  return {key,type:png ? 'image/png':'image/jpeg'};
}
export function readCaseEvidence(key:string) {
  if (!/^[0-9a-f-]{36}$/.test(key)) return;
  return readFile(`${directory}/${key}`).catch(() => undefined);
}
