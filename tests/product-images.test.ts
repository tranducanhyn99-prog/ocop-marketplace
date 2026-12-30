import { afterEach, expect, test, vi } from 'vitest';
import { readFile, unlink } from 'node:fs/promises';
import { Writable } from 'node:stream';
import { v2 as cloud } from 'cloudinary';
import { savePhoto, localBytes, syncPhoto, cloudUrl } from '../src/server/product-images';

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });
function enable() {
  vi.stubEnv('IMAGE_STORAGE','cloudinary');
  vi.stubEnv('CLOUDINARY_CLOUD_NAME','mv-demo');
  vi.stubEnv('CLOUDINARY_API_KEY','12345');
  vi.stubEnv('CLOUDINARY_API_SECRET','test-only');
  vi.stubEnv('CLOUDINARY_FOLDER','mienviet/test');
}
test('local copy survives a failed upload and can be retried', async () => {
  const photo = await savePhoto(new File([new Uint8Array(await readFile('public/market/coffee.webp'))], 'x.webp'));
  expect(photo).toBeTruthy();
  const path = '.mv-private/product-images/' + photo + '.webp';
  try {
    expect(await localBytes(photo!)).toEqual(await readFile(path));
    enable();
    const send = vi.spyOn(cloud.uploader, 'upload_stream').mockImplementationOnce(() => { throw new Error('offline'); });
    vi.stubEnv('IMAGE_STORAGE','local');
    expect(await syncPhoto(photo!)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    enable();
    expect(await syncPhoto(photo!)).toBe(false);
    expect(await cloudUrl(photo!)).toBeUndefined();
    expect(await localBytes(photo!)).toEqual(await readFile(path));
    send.mockImplementationOnce(((options: {public_id:string}, cb: (err:null, result:unknown)=>void) =>
      new Writable({write(_chunk,_enc,done){done()},final(done){cb(null,{public_id:options.public_id}); done()}})) as unknown as typeof cloud.uploader.upload_stream);
    expect(await syncPhoto(photo!)).toBe(true);
    expect(await cloudUrl(photo!)).toContain('/mienviet/test/'+photo);
    vi.stubEnv('IMAGE_STORAGE','local');
    expect(await cloudUrl(photo!)).toBeUndefined();
  } finally {
    await unlink(path);
    await unlink(path+'.cloud').catch(()=>{});
  }
});
test('rejects forged formats, excess size and private paths',async()=>{
  await expect(savePhoto(new File(['<svg/>'],'x.png',{type:'image/png'}))).rejects.toThrow();
  await expect(savePhoto(new File([new Uint8Array(1048577)],'x.jpg'))).rejects.toThrow();
  enable();
  const send=vi.spyOn(cloud.uploader,'upload_stream');
  expect(await localBytes('../files/private')).toBeUndefined();
  expect(await syncPhoto('../files/private')).toBe(false);
  expect(send).not.toHaveBeenCalled();
});
