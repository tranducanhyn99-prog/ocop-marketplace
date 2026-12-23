import { desc, eq, sql } from 'drizzle-orm';
import { requireThat, type DB } from './account';
import { canAccess, type Grant } from './authorization';
import { events } from './schema';

export const fields = {
  commission:['Hoa hồng (điểm cơ bản, 100 = 1%)',300,0,10000],
  hold:['Giữ tồn (phút)',15,1,1440],
  confirmFresh:['Xác nhận hàng tươi (giờ)',6,1,720],
  confirmOther:['Xác nhận nhóm khác (giờ)',24,1,720],
  prepareFresh:['Bàn giao hàng tươi (giờ)',12,1,720],
  prepareOther:['Bàn giao nhóm khác (giờ)',48,1,720],
  extraFee:['Phụ phí mỗi đơn (đồng)',0,0,10000000],
  maxHours:['Giới hạn hành trình (giờ)',720,1,720],
  lowStock:['Cảnh báo dưới số lượng',10,1,1000000],
  fresh:['Đổi trả hàng tươi (giờ)',24,1,8760],
  fragile:['Đổi trả hàng dễ vỡ (giờ)',72,1,8760],
  regular:['Đổi trả hàng thường (giờ)',168,1,8760],
  review:['Duyệt hồ sơ (giờ)',48,1,720],
} as const;
export type Rules = Record<keyof typeof fields,number>;
export const keys = Object.keys(fields) as (keyof Rules)[];
const target='settings/operations';

export function history(db:DB) {
  return db.select().from(events).where(eq(events.target,target)).orderBy(desc(events.id)).limit(30);
}

export async function settings(db:DB):Promise<Rules> {
  const [row]=await db.select({data:events.after}).from(events).where(eq(events.target,target)).orderBy(desc(events.id)).limit(1);
  const defaults:Record<string,number>=Object.fromEntries(keys.map(k=>[k,fields[k][1]]));
  defaults.hold=Number(process.env.MV_CHECKOUT_HOLD_MINUTES??15);
  for(const group of ['fresh','fragile','regular']) {
    defaults[group]=Number(process.env['MV_RETURN_'+group.toUpperCase()+'_HOURS']??defaults[group]);
  }
  return {...defaults,...(row?JSON.parse(row.data):{})};
}

export async function saveSettings(db:DB,grant:Grant,actor:string,rules:Rules,reason:string,expected?:string) {
  requireThat(canAccess(grant,{action:'system:configure',target:{kind:'platform'}}));
  requireThat(reason.trim().length>0 && reason.length<=500);
  for(const key of keys) {
    const [, ,min,max]=fields[key];
    requireThat(Number.isInteger(rules[key]) && rules[key]>=min && rules[key]<=max);
  }
  requireThat(rules.confirmFresh<=rules.prepareFresh && rules.confirmOther<=rules.prepareOther);
  await db.transaction(async tx=>{
    await tx.execute(sql`select pg_advisory_xact_lock(570057)`);
    const before=JSON.stringify(await settings(tx));
    requireThat(expected===undefined || before===expected,'Cấu hình đã thay đổi.');
    await tx.insert(events).values({actor,role:grant.role,target,before,
      after:JSON.stringify(Object.fromEntries(keys.map(k=>[k,rules[k]]))),reason:reason.trim()});
  });
}
