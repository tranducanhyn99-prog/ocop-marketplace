import { expect, it } from 'vitest';
import { csv } from '../src/server/report-files';

it('exports every row in an Excel-compatible UTF-8 CSV', () => {
  const rows = Array.from({length: 102}, (_, index) => [`Đơn ${index}`, -index]);
  const result = csv({title: 'Báo cáo', caption: 'Tháng 1', headers: ['Đơn', 'Số'], rows}).toString();
  expect(result.startsWith('\ufeff"Báo cáo"\r\n"Tháng 1"\r\n"Đơn","Số"\r\n')).toBe(true);
  expect(result).toContain('"Đơn 101",-101\r\n');
});

it('escapes text, neutralizes formulas and retains numeric negatives', () => {
  const result = csv({
    title: 'Báo cáo', caption: 'Kỳ thử', headers: ['Nội dung'],
    rows: [['Cà phê, "Huế"\nxuống dòng'], ['  =1+2'], ['+12'], ['-12'], ['@mẫu'], [-12]],
  }).toString();
  expect(result).toContain('"Cà phê, ""Huế""\nxuống dòng"\r\n');
  expect(result).toContain(`"'  =1+2"\r\n"'+12"\r\n"'-12"\r\n"'@mẫu"\r\n-12\r\n`);
});
