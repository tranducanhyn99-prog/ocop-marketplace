import { createHmac, timingSafeEqual } from 'node:crypto';

export const VNPAY_SANDBOX_METHOD = 'vnpay-sandbox';
const paymentUrl = 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const vietnamOffset = 7 * 3_600_000;

type Config = { tmnCode:string; secret:string; returnUrl:URL };
export function vnpaySandboxConfig():Config | undefined {
  if (process.env.MV_VNPAY_SANDBOX !== '1') return;
  const tmnCode = process.env.MV_VNPAY_TMN_CODE;
  const secret = process.env.MV_VNPAY_HASH_SECRET;
  const origin = URL.parse(process.env.MV_VNPAY_RETURN_ORIGIN ?? '');
  if (!tmnCode || !/^[A-Za-z0-9]{8}$/.test(tmnCode) || !secret?.trim() || !origin || origin.protocol !== 'https:' ||
    origin.username || origin.password || origin.href !== `${origin.origin}/`) return;
  const returnUrl = new URL('/api/checkout/vnpay/return',origin);
  if (returnUrl.href.length <= 255) return {tmnCode,secret,returnUrl};
}

// PAY 2.1.0 Node sample: sort fields and form-encode spaces before HMAC-SHA512.
// https://sandbox.vnpayment.vn/apis/docs/chuyen-doi-thuat-toan/changeTypeHash.html
function canonical(fields:Map<string,string>) {
  const encode = (text:string) => encodeURIComponent(text).replaceAll('%20','+');
  return [...fields.keys()].sort().map(key => `${encode(key)}=${encode(fields.get(key)!)}`).join('&');
}
const hmac = (query:string, secret:string) => createHmac('sha512',secret).update(query,'utf8').digest();
const vnpayDate = (date:Date) => new Date(+date + vietnamOffset).toISOString().slice(0,19).replace(/\D/g,'');

function parseVnpayDate(value:string | undefined) {
  const parts = value?.match(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/);
  if (!parts) return;
  const [,year,month,day,hour,minute,second] = parts;
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`);
  if (Number.isFinite(+date) && vnpayDate(date) === value) return date;
}

export function vnpaySandboxUrl(config:Config, payment:{id:string; amount:number; createdAt:Date; expiresAt:Date}, ip:string) {
  const reference = payment.id.replaceAll('-','');
  const fields = new Map(Object.entries({vnp_Version:'2.1.0', vnp_Command:'pay', vnp_TmnCode:config.tmnCode,
    vnp_Amount:String(payment.amount * 100), vnp_CurrCode:'VND', vnp_CreateDate:vnpayDate(payment.createdAt),
    vnp_ExpireDate:vnpayDate(payment.expiresAt), vnp_IpAddr:ip, vnp_Locale:'vn', vnp_OrderType:'other',
    vnp_OrderInfo:`Thanh toan Mien Viet ${reference}`, vnp_TxnRef:reference, vnp_ReturnUrl:config.returnUrl.href}));
  const query = canonical(fields);
  return `${paymentUrl}?${query}&vnp_SecureHash=${hmac(query,config.secret).toString('hex')}`;
}

export type VnpayCallback = {id:string; amount:number; capturedAt:Date | null};
type Verification = {ok:true; payment:VnpayCallback} | {ok:false; code:'04'|'97'|'99'};
export function verifyVnpayCallback(config:Config, query:URLSearchParams):Verification {
  const fields = new Map<string,string>();
  for (const [key,value] of query) {
    if (!key.startsWith('vnp_')) continue;
    if (!/^vnp_[A-Za-z0-9_]+$/.test(key) || fields.has(key)) return {ok:false,code:'97'};
    fields.set(key,value);
  }
  const hash = fields.get('vnp_SecureHash');
  fields.delete('vnp_SecureHash');
  fields.delete('vnp_SecureHashType');
  if (!hash || !/^[A-Fa-f0-9]{128}$/.test(hash) || !timingSafeEqual(Buffer.from(hash,'hex'),hmac(canonical(fields),config.secret)) ||
    fields.get('vnp_TmnCode') !== config.tmnCode) return {ok:false,code:'97'};

  const ref = fields.get('vnp_TxnRef')?.match(/^([a-f0-9]{8})([a-f0-9]{4})([a-f0-9]{4})([a-f0-9]{4})([a-f0-9]{12})$/);
  const response = fields.get('vnp_ResponseCode') ?? '';
  const status = fields.get('vnp_TransactionStatus') ?? '';
  if (!ref || !/^\d{2}$/.test(response) || !/^\d{2}$/.test(status) || !/^\d{1,15}$/.test(fields.get('vnp_TransactionNo') ?? '')) return {ok:false,code:'99'};
  const scaled = fields.get('vnp_Amount') ?? '';
  const amount = Number(scaled) / 100;
  if (!/^\d{1,12}$/.test(scaled) || !Number.isInteger(amount) || amount <= 0) return {ok:false,code:'04'};
  const id = ref.slice(1).join('-');
  if (response !== '00' || status !== '00') return {ok:true,payment:{id,amount,capturedAt:null}};
  // A successful receipt must provide a usable provider time; never substitute callback time.
  const capturedAt = parseVnpayDate(fields.get('vnp_PayDate'));
  return capturedAt ? {ok:true,payment:{id,amount,capturedAt}} : {ok:false,code:'99'};
}
