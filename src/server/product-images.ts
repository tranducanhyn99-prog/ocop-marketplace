import { samplePhotos } from './sample-photos';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { v2 as cloud } from 'cloudinary';
import sharp from 'sharp';
import { Invalid } from './account';

const directory = '.mv-private/product-images';
const isSample = (key: string) => Object.hasOwn(samplePhotos, key);
export const uploaded = /^img-[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const path = (key:string) => directory + '/' + key + '.webp';

export async function savePhoto(file?:File) {
  if (!file?.size) return;
  if (file.size > 1048576) throw new Invalid('Mỗi ảnh tối đa 1 MB.');
  const key = 'img-' + randomUUID();
  let bytes: Buffer;
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), {limitInputPixels: 20000000});
    const meta = await image.metadata();
    if (!['jpeg','png','webp'].includes(meta.format) || (meta.pages ?? 1) > 1) throw Error();
    bytes = await image.rotate().resize(1600,1600,{fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();
  } catch {
    throw new Invalid('Cần ảnh JPEG, PNG hoặc WebP tĩnh hợp lệ dưới 20 megapixel.');
  }
  await mkdir(directory,{recursive:true,mode:0o700});
  await writeFile(path(key),bytes,{flag:'wx', mode:0o600});
  return key;
}

export async function localBytes(key:string) {
  if (!uploaded.test(key) && !isSample(key)) return;
  return readFile(isSample(key) ? 'public/market/'+key+'.webp' : path(key)).catch(()=>undefined);
}

function config(key:string) {
  const {IMAGE_STORAGE,CLOUDINARY_CLOUD_NAME:name,CLOUDINARY_API_KEY:api_key,
    CLOUDINARY_API_SECRET:api_secret,CLOUDINARY_FOLDER:folder} = process.env;
  if (IMAGE_STORAGE !== 'cloudinary' || (!uploaded.test(key) && !isSample(key)) ||
      !name || !/^[a-zA-Z0-9_-]+$/.test(name) || !api_key || !api_secret ||
      !folder || !/^[\w-]+(?:\/[\w-]+)*$/.test(folder)) return;
  const public_id = folder+'/'+key;
  return {options:{cloud_name:name,api_key,api_secret,public_id},
    url:'https://res.cloudinary.com/'+name+'/image/upload/f_auto,q_auto,w_1000,c_limit/'+public_id+'.webp'};
}

export async function cloudUrl(key:string) {
  const target = config(key);
  if (target && await readFile(path(key)+'.cloud','utf8').catch(()=>null) === target.url) return target.url;
}

// Only called for published images or bundled samples. Never send a client path.
export async function syncPhoto(key:string) {
  const target = config(key);
  if (!target) return false;
  try {
    if (await cloudUrl(key)) return true;
    const bytes = await localBytes(key);
    if (!bytes) return false;
    await new Promise<void>((resolve,reject)=>{
      const stream = cloud.uploader.upload_stream({...target.options, overwrite:false,timeout:8000},
        (err,result)=> !err && result?.public_id === target.options.public_id ? resolve() : reject(Error()));
      stream.on('error',reject);
      stream.end(bytes);
    });
    await mkdir(directory,{recursive:true,mode:0o700});
    await writeFile(path(key)+'.cloud',target.url);
    return true;
  } catch {
    return false;
  }
}
