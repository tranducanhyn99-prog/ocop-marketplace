import { join } from 'node:path';
import PDFDocument from 'pdfkit';
import writeExcelFile from 'write-excel-file/node';
import type { Report } from './reports';

export async function xlsx(report:Report) {
  return writeExcelFile([[report.title],[report.caption],report.headers,...report.rows]).toBuffer();
}
export function csv(report: Report) {
  const rows = [[report.title], [report.caption], report.headers, ...report.rows];
  const lines = rows.map(row => row.map(value => {
    if (typeof value === 'number') return String(value);
    const text = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(value) ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(','));
  return Buffer.from('\ufeff' + lines.join('\r\n') + '\r\n', 'utf8');
}

export async function pdf(report:Report) {
  const font = join(process.cwd(),'node_modules/dejavu-fonts-ttf/ttf/DejaVuSans.ttf');
  const doc = new PDFDocument({layout:'landscape',size:'A4',margin:28,font});
  const result = new Promise<Buffer>((resolve,reject) => {
    const chunks:Buffer[] = [];
    doc.on('data',chunk=>chunks.push(chunk));
    doc.on('end',()=>resolve(Buffer.concat(chunks)));
    doc.on('error',reject);
  });
  const margin=28, width=(doc.page.width-2*margin)/report.headers.length;
  function line(row:(string|number)[],header=false) {
    const text = row.map(String);
    doc.fontSize(header?9:8);
    const height = Math.max(...text.map(s=>doc.heightOfString(s,{width:width-10})),12)+8;
    if (doc.y+height > doc.page.height-margin) { doc.addPage(); line(report.headers,true); }
    doc.fontSize(header?9:8);
    const y = doc.y;
    if (header) doc.rect(margin,y,width*report.headers.length,height).fill('#e7efe9');
    doc.fillColor('#202927');
    text.forEach((value,i)=>doc.text(value,margin+i*width+4,y+4,{width:width-10}));
    doc.y=y+height;
  }
  doc.fontSize(18).text(report.title); doc.moveDown(0.5); doc.fontSize(10).text(report.caption); doc.moveDown(0.5);
  line(report.headers,true);
  for (const row of report.rows) line(row);
  if (!report.rows.length) doc.text('Không có dữ liệu trong phạm vi đã chọn.',margin);
  doc.end();
  return result;
}
