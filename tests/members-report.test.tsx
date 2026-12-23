// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Page from '../src/app/bao-cao/page';
import { readReport } from '../src/server/reports';

vi.mock('../src/server/account', () => ({ database: vi.fn() }));
vi.mock('../src/server/session', () => ({
  workspace: async () => ({ active: { role: 'CooperativeManager', scope: { kind: 'cooperative', id: 'htx' } } }),
}));
vi.mock('../src/server/reports', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/server/reports')>(),
  readReport: vi.fn(),
}));

afterEach(cleanup);

it.each([
  { returned: [0, 2], remaining: ['6', '2'] },
  { returned: [1, 1], remaining: ['5', '3'] },
])('plots the quantity still sold after returns of $returned', async ({ returned, remaining }) => {
  vi.mocked(readReport).mockResolvedValue({
    title: 'Sản lượng thành viên',
    caption: 'Kỳ tháng 1',
    headers: ['Thành viên', 'Sản phẩm', 'Đã cung ứng', 'Đã giao', 'Hoàn trả', 'Cách phân bổ'],
    rows: [
      ['A', 'Mật ong', 6, 6, returned[0], 'Theo lô'],
      ['B', 'Mật ong', 4, 4, returned[1], 'Theo lô'],
    ],
  });
  render(await Page({ searchParams: Promise.resolve({ kind: 'members', from: '2026-01-01', to: '2026-01-31' }) }));
  const chart = screen.getByRole('region', { name: 'Số lượng thực bán theo thành viên và sản phẩm' });
  expect(within(chart).getAllByRole('meter').map((meter) => meter.getAttribute('value'))).toEqual(remaining);
});
