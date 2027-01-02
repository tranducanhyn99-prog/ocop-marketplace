import { database } from '../../../../server/account';
import { csv, pdf, xlsx } from '../../../../server/report-files';
import { isKind, readReport, reportPeriod } from '../../../../server/reports';
import { workspace } from '../../../../server/session';

const formats = {
  csv: { encode: csv, type: 'text/csv; charset=utf-8' },
  pdf: { encode: pdf, type: 'application/pdf' },
  xlsx: { encode: xlsx, type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
};

export async function GET(request:Request,{params}:{params:Promise<{kind:string}>}) {
  const ctx = await workspace();
  if (!ctx) return new Response(null,{status:401});
  const {kind}=await params, query=new URL(request.url).searchParams, format=query.get('format');
  if (!isKind(kind)) return new Response(null,{status:404});
  const period=reportPeriod(query.get('from') ?? undefined,query.get('to') ?? undefined);
  if (!period || (format !== 'csv' && format !== 'xlsx' && format !== 'pdf')) return new Response('Kỳ hoặc định dạng không hợp lệ.',{status:400});
  const report=await readReport(database(),ctx.active,kind,period);
  if (!report) return new Response(null,{status:404});
  const { encode, type } = formats[format];
  const body = await encode(report);
  return new Response(new Uint8Array(body),{headers:{
    'Content-Type':type,
    'Content-Disposition':`attachment; filename="mien-viet-${kind}-${period.first}.${format}"`,
    'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
  }});
}
