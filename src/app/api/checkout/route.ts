import { ZodError, z } from 'zod';
import { database, Invalid } from '../../../server/account';
import { checkoutInput, checkoutPreview, confirmCheckout, confirmInput, receiveDemoPayment } from '../../../server/checkout';
import { workspace } from '../../../server/session';

const command = z.discriminatedUnion('action', [checkoutInput.extend({action:z.literal('preview')}),confirmInput.extend({action:z.literal('confirm')}),
  z.object({action:z.literal('demo-payment'),id:z.uuid(),reference:z.union([z.uuid(),z.string().regex(/^[A-Z0-9]{25}$/)]),amount:z.number().int().positive()})]);

export async function POST(request:Request) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) return Response.json({error:'Chỉ nhận JSON.'},{status:415});
  const ctx = await workspace();
  if (!ctx) return Response.json({error:'Cần đăng nhập.'},{status:401});
  if (ctx.active.role !== 'Customer') return Response.json({error:'Cần chuyển sang vai trò Người mua.'},{status:403});
  const {user} = ctx;
  try {
    const input = command.parse(await request.json());
    const db = database();
    if (input.action === 'preview') return Response.json(await checkoutPreview(db,user.id,input));
    if (input.action === 'confirm') {
      const result = await confirmCheckout(db,user.id,input);
      return Response.json(result,{status:result.ok ? 200 : 409});
    }
    await receiveDemoPayment(db,user.id,input.id,input.reference,input.amount);
    return Response.json({ok:true});
  } catch (error) {
    if (error instanceof Invalid || error instanceof ZodError || error instanceof SyntaxError) {
      return Response.json({error:error instanceof Invalid ? error.message : 'Dữ liệu đặt hàng không hợp lệ.'},{status:400});
    }
    throw error;
  }
}
