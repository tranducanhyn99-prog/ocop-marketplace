import { redirect } from 'next/navigation';
import { database } from '../../server/account';
import { listAddresses } from '../../server/customer';
import { provinces } from '../../server/provinces';
import { workspace } from '../../server/session';
import { CheckoutCart } from './cart';
import '../tai-khoan/style.css';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const buyNow = (await searchParams)['mua-ngay'] === '1';
  const ctx = await workspace();
  if (ctx && ctx.active.role !== 'Customer') redirect('/khong-gian');
  const addresses = ctx ? await listAddresses(database(), ctx.user.id) : [];
  return (
    <main className="account checkout">
      <h1>Đặt hàng</h1>
      <p className="trial-note">Thanh toán thử nghiệm. Chỉ dùng dữ liệu mẫu, không chuyển tiền thật.</p>
      <CheckoutCart
        key={(ctx?.user.id ?? 'guest') + (buyNow ? ':buy-now' : ':cart')}
        owner={ctx?.user.id ?? 'guest'}
        sandbox={process.env.MV_VNPAY_SANDBOX === "1"}
        addresses={addresses
          .filter((a) => a.province && provinces[a.province])
          .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
          .map(({ id, address, province }) => ({
            id,
            address: `${address} · ${provinces[province!]}`,
            province: province!,
          }))}
        buyNow={buyNow}
      />
    </main>
  );
}
