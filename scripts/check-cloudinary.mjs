import { v2 as cloud } from 'cloudinary';

const { CLOUDINARY_CLOUD_NAME: cloud_name, CLOUDINARY_API_KEY: api_key,
  CLOUDINARY_API_SECRET: api_secret, CLOUDINARY_FOLDER: folder } = process.env;
if (!cloud_name || !/^[a-zA-Z0-9_-]+$/.test(cloud_name) || !api_key || !api_secret ||
    !folder || !/^[\w-]+(?:\/[\w-]+)*$/.test(folder)) {
  console.error('Thiếu cấu hình Cloudinary hoặc tên kho, thư mục không hợp lệ.');
  process.exitCode = 1;
} else {
  try {
    const result = await cloud.api.ping({cloud_name, api_key, api_secret, timeout:8000});
    if (result.status !== 'ok') throw Error();
    console.log('Cloudinary phản hồi thành công. Chưa thử tải ảnh.');
  } catch {
    console.error('Chưa xác minh được Cloudinary. Kiểm tra mạng và quyền Admin API của khóa.');
    process.exitCode = 1;
  }
}
