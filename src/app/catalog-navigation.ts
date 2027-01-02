import { safeNext } from '../server/account';

export function productHref(id: string, back: string, province?: string) {
  const query = new URLSearchParams({ back });
  if (province) query.set('province', province);
  return `/san-pham/${id}?${query}`;
}

export function productBack(value: unknown) {
  const href = safeNext(value);
  if (href === '/' && value === '/') return { href, label: 'Trang chủ' };
  const path = href.split(/[?#]/, 1)[0];
  if (path === '/tim-kiem') return { href, label: 'Kết quả tìm kiếm' };
  if (path === '/yeu-thich') return { href, label: 'Đã lưu' };
  if (/^\/gian-hang\/[\w-]+$/.test(path)) return { href, label: 'Gian hàng' };
  if (/^\/htx\/[\w-]+$/.test(path)) return { href, label: 'Hợp tác xã' };
  if (/^\/bo-suu-tap(?:\/[\w-]+)?$/.test(path)) return { href, label: 'Bộ sưu tập' };
  return { href: '/bo-suu-tap', label: 'Bộ sưu tập' };
}
