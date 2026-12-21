import { verifyVnpayCallback, vnpaySandboxConfig } from '../../../../../server/vnpay-sandbox';

export async function GET(request:Request) {
  const headers = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
  const config = vnpaySandboxConfig();
  if (!config) return new Response(null,{status:404,headers});
  const callback = verifyVnpayCallback(config,new URL(request.url).searchParams);
  const location = new URL('/don-hang',config.returnUrl);
  location.searchParams.set('msg',callback.ok
    ? 'Đã quay lại từ VNPAY Sandbox. Xem trạng thái thanh toán trong đơn hàng.'
    : 'Không xác minh được thông báo VNPAY Sandbox. Xem trạng thái thanh toán trong đơn hàng.');
  return new Response(null,{status:303,headers:{...headers,Location:location.href}});
}
