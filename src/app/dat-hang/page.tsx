import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { listAddresses } from '../../server/customer';
import { provinces } from '../../server/provinces';
import { workspace } from '../../server/session';
import { CheckoutCart } from './cart';
import '../tai-khoan/style.css';

export default async function Page({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const buyNow = (await searchParams)['mua-ngay'] === '1';
  const ctx = await workspace();
  if (!ctx) redirect('/tai-khoan?next=' + encodeURIComponent('/dat-hang' + (buyNow ? '?mua-ngay=1' : '')));
  if (ctx.active.role !== 'Customer') redirect('/khong-gian');
  const addresses = await listAddresses(database(),ctx.user.id);
  return <main className="account"><h1>Đặt hàng</h1><CheckoutCart sandbox={process.env.MV_VNPAY_SANDBOX === '1'} addresses={addresses.filter(a=>a.province && provinces[a.province]).sort((a,b)=>Number(b.isDefault)-Number(a.isDefault)).map(({id,address,province}) => ({id,address:`${address} · ${provinces[province!]}`,province:province!}))} buyNow={buyNow}/></main>;
}
