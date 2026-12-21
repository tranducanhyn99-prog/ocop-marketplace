import { createHmac } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import { buyer, db, email } from './fixture';
import { GET as ipn } from '../src/app/api/checkout/vnpay/ipn/route';
import { GET as browserReturn } from '../src/app/api/checkout/vnpay/return/route';
import { GET as start } from '../src/app/api/checkout/vnpay/[id]/start/route';
import { checkoutPreview, confirmCheckout, expireCheckout, listCheckouts, receiveDemoPayment } from '../src/server/checkout';
import { applications, customerAddresses, deliveryRoutes, inventoryLots, phoneChecks, products, productSkus, shops } from '../src/server/schema';

const viewer = vi.hoisted(() => ({ current: undefined as {user:{id:string};active:{role:string}} | undefined }));
vi.mock('../src/server/session', () => ({ workspace: async () => viewer.current }));
vi.mock('../src/server/account', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/server/account')>(), database: () => db,
}));

const tmnCode = 'TESTV210';
const secret = 'fake-secret-for-vnpay-tests-only';
const origin = 'https://merchant.example.test';
const base = `${origin}/api/checkout/vnpay`;
const providerDate = (date:Date) => new Date(+date + 7*3_600_000).toISOString().slice(0,19).replace(/\D/g,'');

function enable() {
  vi.stubEnv('MV_VNPAY_SANDBOX','1');
  vi.stubEnv('MV_VNPAY_TMN_CODE',tmnCode);
  vi.stubEnv('MV_VNPAY_HASH_SECRET',secret);
  vi.stubEnv('MV_VNPAY_RETURN_ORIGIN',origin);
}
afterEach(() => {
  vi.unstubAllEnvs();
  viewer.current = undefined;
});

async function checkout(at:Date, common:'sandbox'|'vietqr' = 'sandbox') {
  const customer = await buyer(email());
  const seller = await buyer(email());
  const [application] = await db.insert(applications).values({owner:seller.id,state:'approved',profile:{},files:{}}).returning();
  const [shop] = await db.insert(shops).values({owner:seller.id,application:application.id,registration:crypto.randomUUID(),activatedAt:at}).returning();
  const lines = [];
  for (const [i,price] of [230000,320000].entries()) {
    const content = {name:`Hàng ${i}`,category:i ? 'Đồ uống' as const : 'Nông sản' as const,tags:'',origin:'Huế',storage:'Khô',ingredients:'Mẫu',process:'Mẫu',season:'Đang vào mùa' as const,photo:'' as const};
    const [product] = await db.insert(products).values({shop:shop.id,producer:seller.id,draft:content,published:content}).returning();
    const [sku] = await db.insert(productSkus).values({product:product.id,shop:shop.id,code:`SP${i}`,price,grams:500,package:'Hộp'}).returning();
    await db.insert(inventoryLots).values({sku:sku.id,code:`LO${i}`,quantity:5});
    lines.push({sku:sku.id,quantity:1});
  }
  await db.insert(deliveryRoutes).values({shop:shop.id,province:'46',service:'standard',hours:6,baseFee:0,feePerKg:0});
  const [address] = await db.insert(customerAddresses).values({owner:customer.id,address:'Địa chỉ mô phỏng, Huế',province:'46',category:'Nhà riêng'}).returning();
  await db.insert(phoneChecks).values({owner:customer.id,phone:'0900000000',verifiedAt:at});
  const input = {address:address.id,province:'46',service:'standard' as const,lines};
  const preview = await checkoutPreview(db,customer.id,input,at);
  expect(await confirmCheckout(db,customer.id,{...input,key:crypto.randomUUID(),accepted:preview.revision,common},at)).toMatchObject({ok:true});
  const current = async () => (await listCheckouts(db,customer.id))[0];
  const {payments:[payment]} = await current();
  return {customer,payment,current};
}

function callback(id:string, at:Date, changes:Record<string,string> = {}) {
  const params = new URLSearchParams({vnp_TmnCode:tmnCode,vnp_TxnRef:id.replaceAll('-',''),vnp_OrderInfo:'Thanh toan Mien Viet',vnp_Amount:'55000000',
    vnp_PayDate:providerDate(at),vnp_BankCode:'NCB',vnp_TransactionNo:'14226112',vnp_ResponseCode:'00',vnp_TransactionStatus:'00',...changes});
  params.sort();
  params.set('vnp_SecureHash',createHmac('sha512',secret).update(params.toString()).digest('hex'));
  return params;
}
const submit = async (params:URLSearchParams, method='GET') => (await (await ipn(new Request(`${base}/ipn?${params}`,{method}))).json()).RspCode;
const open = (id:string) => start(new Request(`${base}/${id}/start`,{headers:{'x-forwarded-for':'198.51.100.42'}}),{params:Promise.resolve({id})});
const recent = () => new Date(Math.floor(Date.now()/1000)*1000 - 30_000 + 200);

it('opts in only with sandbox config, and never lets a local simulator settle a provider payment', async () => {
  vi.stubEnv('MV_VNPAY_SANDBOX','0');
  const local = await checkout(recent());
  expect(local.payment.method).toBe('sandbox');
  expect((await ipn(new Request(`${base}/ipn`))).status).toBe(404);
  enable();
  const {customer,payment} = await checkout(recent());
  expect(payment.method).toBe('vnpay-sandbox');
  vi.stubEnv('MV_VNPAY_SANDBOX','0');
  await expect(receiveDemoPayment(db,customer.id,payment.id,payment.id,payment.amount)).rejects.toThrow();
  const demo = local.payment;
  await receiveDemoPayment(db,local.customer.id,demo.id,demo.id,demo.amount);
  expect((await local.current()).payments[0].receivedAt).not.toBeNull();
});

it('validates config and never derives the return URL from request headers', async () => {
  enable();
  vi.stubEnv('MV_VNPAY_RETURN_ORIGIN','https://user:password@merchant.example.test');
  await expect(checkout(recent())).rejects.toThrow(/VNPAY/);
  vi.stubEnv('MV_VNPAY_RETURN_ORIGIN','http://merchant.example.test');
  await expect(checkout(recent())).rejects.toThrow(/VNPAY/);
  vi.stubEnv('MV_VNPAY_RETURN_ORIGIN',origin);
  vi.stubEnv('MV_VNPAY_HASH_SECRET','');
  await expect(checkout(recent())).rejects.toThrow(/VNPAY/);
});

it('redirects only the Customer payment owner to the official signed sandbox URL', async () => {
  enable();
  const at = recent();
  const {customer,payment} = await checkout(at);
  expect((await open(payment.id)).status).toBe(401);
  viewer.current = {user:customer,active:{role:'Seller'}};
  expect((await open(payment.id)).status).toBe(403);
  viewer.current = {user:{id:crypto.randomUUID()},active:{role:'Customer'}};
  expect((await open(payment.id)).status).toBe(404);
  viewer.current = {user:customer,active:{role:'Customer'}};
  const response = await open(payment.id);
  expect(response.status).toBe(303);
  expect(response.headers.get('cache-control')).toContain('no-store');
  const location = new URL(response.headers.get('location')!);
  expect(location.origin + location.pathname).toBe('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html');
  const fields = new URLSearchParams({vnp_Version:'2.1.0',vnp_Command:'pay',vnp_TmnCode:tmnCode,vnp_Amount:'55000000',vnp_CurrCode:'VND',
    vnp_CreateDate:providerDate(at),vnp_ExpireDate:providerDate(payment.expiresAt),vnp_IpAddr:'198.51.100.42',vnp_Locale:'vn',vnp_OrderType:'other',
    vnp_OrderInfo:`Thanh toan Mien Viet ${payment.id.replaceAll('-','')}`,vnp_TxnRef:payment.id.replaceAll('-',''),vnp_ReturnUrl:`${base}/return`});
  fields.sort();
  const canonical = fields.toString();
  expect(location.search).toBe(`?${canonical}&vnp_SecureHash=${createHmac('sha512',secret).update(canonical).digest('hex')}`);
  expect(+payment.expiresAt % 1000).toBe(0);
});

it('accepts only authenticated IPN for the correct merchant, method, amount, status and timestamp; the browser return is read-only', async () => {
  vi.stubEnv('MV_VNPAY_SANDBOX','0');
  const local = await checkout(recent());
  enable();
  const at = recent(), capturedAt = new Date(+at + 800);
  const {payment,current} = await checkout(at);
  const good = callback(payment.id,capturedAt);
  const browser = await browserReturn(new Request(`${base}/return?${good}`));
  expect(browser.status).toBe(303);
  expect(new URL(browser.headers.get('location')!).pathname).toBe('/don-hang');
  const tampered = new URLSearchParams(good);
  tampered.set('vnp_ResponseCode','24');
  expect(await submit(tampered)).toBe('97');
  const duplicated = new URLSearchParams(good);
  duplicated.append('vnp_Amount','1');
  expect(await submit(duplicated)).toBe('97');
  expect(await submit(callback(payment.id,capturedAt,{vnp_TmnCode:'WRONG210'}))).toBe('97');
  expect(await submit(callback(crypto.randomUUID(),capturedAt))).toBe('01');
  expect(await submit(callback(local.payment.id,capturedAt))).toBe('01');
  expect(await submit(callback(payment.id,capturedAt,{vnp_Amount:'55000001'}))).toBe('04');
  expect(await submit(callback(payment.id,capturedAt,{vnp_Amount:'23000000'}))).toBe('04');
  expect(await submit(callback(payment.id,capturedAt,{vnp_PayDate:'20260231070112'}))).toBe('99');
  expect(await submit(callback(payment.id,capturedAt,{vnp_PayDate:''}))).toBe('99');
  expect(await submit(callback(payment.id,new Date(Date.now()+60_000)))).toBe('99');
  expect(await submit(callback(payment.id,new Date(+at - 1000)))).toBe('99');
  expect(await submit(callback(payment.id,capturedAt,{vnp_ResponseCode:'24'}))).toBe('00');
  expect(await submit(callback(payment.id,capturedAt,{vnp_TransactionStatus:'02'}))).toBe('00');
  expect((await ipn(new Request(`${base}/ipn?${good}`,{method:'HEAD'}))).status).toBe(405);
  expect((await current()).orders.map(o => [o.status,o.captured])).toEqual([['held_online',0],['held_online',0]]);
  expect((await current()).payments[0].receivedAt).toBeNull();
  expect((await Promise.all([submit(good),submit(good)])).sort()).toEqual(['00','02']);
  const result = await current();
  expect(result.payments[0].receivedAt).toEqual(capturedAt);
  expect(result.orders.map(o => [o.captured,o.status]).sort()).toEqual([[230000,'allocated'],[320000,'allocated']]);
});

it('records a genuine capture at the sandbox deadline for review even before the expiry job', async () => {
  enable();
  const {customer,payment,current} = await checkout(new Date(Date.now() - 3_600_000));
  viewer.current = {user:customer,active:{role:'Customer'}};
  expect((await open(payment.id)).status).toBe(404);
  expect((await current()).orders.map(o => o.status)).toEqual(['held_online','held_online']);
  expect(await submit(callback(payment.id,payment.expiresAt))).toBe('00');
  const result = await current();
  expect(result.payments[0].receivedAt).toEqual(payment.expiresAt);
  expect(result.orders.map(o => [o.reviewAmount,o.status,o.captured]).sort()).toEqual([[230000,'expired',0],[320000,'expired',0]]);
});

it('does not reallocate released stock for a delayed IPN with an earlier provider payment time', async () => {
  enable();
  const {payment,current} = await checkout(new Date(Date.now() - 7_200_000));
  await expireCheckout(db,payment.expiresAt);
  const capturedAt = new Date(+payment.expiresAt - 1000);
  expect(await submit(callback(payment.id,capturedAt))).toBe('00');
  const result = await current();
  expect(result.payments[0].receivedAt).toEqual(capturedAt);
  expect(result.orders.map(o => [o.reviewAmount,o.status,o.captured]).sort()).toEqual([[230000,'expired',0],[320000,'expired',0]]);
});
