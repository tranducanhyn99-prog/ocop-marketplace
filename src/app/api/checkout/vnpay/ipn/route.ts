import { database } from '../../../../../server/account';
import { receiveVnpaySandboxPayment } from '../../../../../server/checkout';
import { verifyVnpayCallback, vnpaySandboxConfig } from '../../../../../server/vnpay-sandbox';

const headers = {'Cache-Control':'no-store'};
const messages = {'00':'Confirm Success','01':'Order not found','02':'Order already confirmed','04':'Invalid amount','97':'Invalid signature','99':'Invalid request'};
const reply = (code:keyof typeof messages) => Response.json({RspCode:code,Message:messages[code]},{headers});

export async function GET(request:Request) {
  if (request.method !== 'GET') return new Response(null,{status:405,headers:{...headers,Allow:'GET'}});
  const config = vnpaySandboxConfig();
  if (!config) return new Response(null,{status:404,headers});
  const observedAt = new Date();
  const callback = verifyVnpayCallback(config,new URL(request.url).searchParams);
  if (!callback.ok) return reply(callback.code);
  try {
    return reply(await receiveVnpaySandboxPayment(database(),callback.payment,observedAt));
  } catch {
    return reply('99');
  }
}
