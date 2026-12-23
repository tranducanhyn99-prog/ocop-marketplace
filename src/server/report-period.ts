import { vietnamMidnight } from './finance';

export function reportPeriod(from?:string,to?:string,now=new Date()) {
  const local = new Date(+now+7*3_600_000);
  const first = from ?? new Date(+local-29*86_400_000).toISOString().slice(0,10), last=to ?? local.toISOString().slice(0,10);
  const valid = (d:string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(+vietnamMidnight(d)) && new Date(+vietnamMidnight(d)+7*3_600_000).toISOString().slice(0,10) === d;
  if (!valid(first) || !valid(last)) return;
  const start=vietnamMidnight(first), end=new Date(+vietnamMidnight(last)+86_400_000);
  if (+end <= +start || +end - +start > 366*86_400_000) return;
  return {first,last,start,end};
}
export type ReportPeriod = NonNullable<ReturnType<typeof reportPeriod>>;
