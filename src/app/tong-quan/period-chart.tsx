import type { Report } from '../../server/reports';

type Series = Record<string, number>;

export const orderLabels: Record<string, string> = {
  held_cod: 'Chờ xác nhận COD', held_online: 'Chờ thanh toán', allocated: 'Đã phân bổ',
  shipped: 'Đã bàn giao', delivered: 'Đã giao đủ', completed: 'Đã hoàn thành',
  returning: 'Đang chuyển hoàn', returned: 'Đã hoàn kiện', expired: 'Hết hạn', cancelled: 'Đã hủy',
};

export function memberSeries(report: Report | undefined, measure: 'units' | 'revenue'): Series {
  if (!report) return {};
  const shipped = report.headers.indexOf('Đã giao');
  const returned = report.headers.indexOf('Hoàn trả');
  const net = report.headers.indexOf('Tiền hàng ròng');
  if (measure === 'revenue' && net < 0) return {};
  const totals: Series = {};
  for (const row of report.rows) {
    const member = String(row[0]);
    const value = measure === 'units' ? Number(row[shipped]) - Number(row[returned]) : Number(row[net]);
    totals[member] = (totals[member] ?? 0) + value;
  }
  return totals;
}

export function PeriodChart({ id, title, unit, current, previous, labels = {}, note, missingAsBlank = false }: {
  id: string;
  title: string;
  unit: string;
  current: Series;
  previous: Series;
  labels?: Record<string, string>;
  note?: string;
  missingAsBlank?: boolean;
}) {
  const keys = [...new Set([...Object.keys(current), ...Object.keys(previous)])];
  const scale = keys.reduce((max, key) => Math.max(max, Math.abs(current[key] ?? 0), Math.abs(previous[key] ?? 0)), 1);
  const show = (value: number) => value.toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' ' + unit;
  function cell(value: number | undefined) {
    if (value === undefined && missingAsBlank) return <td>—</td>;
    value ??= 0;
    return <td><span>{show(value)}</span><meter aria-hidden="true" max={scale} value={Math.abs(value)} /></td>;
  }
  return <section aria-labelledby={id} className="period-chart">
    <h2 id={id}>{title}</h2>
    {note && <p>{note}</p>}
    {!Object.values(current).some(value => value !== 0) && <p>Không có dữ liệu phát sinh trong kỳ này.</p>}
    {keys.length > 0 && <div className="scroll"><table>
      <thead><tr><th scope="col">Chỉ số ({unit})</th><th scope="col">Kỳ này</th><th scope="col">Kỳ trước</th></tr></thead>
      <tbody>{keys.map(key => <tr key={key}><th scope="row">{labels[key] ?? key}</th>
        {cell(current[key])}{cell(previous[key])}</tr>)}</tbody>
    </table></div>}
  </section>;
}
