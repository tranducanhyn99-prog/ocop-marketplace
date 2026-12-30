'use server';
import { after } from 'next/server';
import { syncCover } from '../../server/cover';
import { redirect } from 'next/navigation';
import { viewer } from '../../server/session';
import { database, Invalid } from '../../server/account';
import { decide } from '../../server/review';
export async function decision(f: FormData) {
  const u = await viewer(),
    action = String(f.get('action')),
    path = action === 'appeal' ? '/ban-hang' : '/kiem-duyet';
  if (!u) redirect('/tai-khoan');
  try {
    await decide(database(), u.id, Number(f.get('id')), action, String(f.get('reason') || ''));
    if (action==='approved' && process.env.IMAGE_STORAGE==='cloudinary') {
      after(async()=>{
        if (!await syncCover(database(),Number(f.get('id'))).catch(()=>false)) console.warn('Chưa đồng bộ ảnh bìa. Đang dùng ảnh cục bộ.');
      });
    }
  } catch (e) {
    if (!(e instanceof Invalid)) throw e;
    redirect(path + '?msg=' + encodeURIComponent(e.message));
  }
  redirect(path + '?msg=' + encodeURIComponent('Đã ghi nhận quyết định.'));
}
