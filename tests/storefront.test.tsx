// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import Market from '../src/market/Market';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('shows loading, then renders the products returned by the API', async () => {
  const request = vi.fn().mockResolvedValue(
    Response.json([
      {
        id: 'dau',
        name: 'Dâu từ API',
        unit: '500 g',
        rating: '4,8',
        price: 110000,
        fresh: true,
      },
    ]),
  );
  vi.stubGlobal('fetch', request);
  render(<Market />);
  expect(screen.getByText('Đang tải sản phẩm…')).toBeDefined();
  expect(await screen.findByText('Dâu từ API')).toBeDefined();
  expect(request.mock.calls[0][0]).toBe('/api/demo/products');
  expect(screen.getAllByRole('article')).toHaveLength(1);
});

it('recovers from a failed request and distinguishes an empty response', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce(new Response('error', { status: 503 }))
    .mockResolvedValueOnce(Response.json([]));
  vi.stubGlobal('fetch', request);
  render(<Market />);
  expect((await screen.findByRole('alert')).textContent).toContain('Không tải được sản phẩm');
  fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
  expect(await screen.findByText('Chưa có sản phẩm.')).toBeDefined();
  expect(request).toHaveBeenCalledTimes(2);
});

it('rejects an invalid product instead of rendering a broken card', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([{ id: '../bad' }])));
  render(<Market />);
  expect(await screen.findByRole('alert')).toBeDefined();
  expect(screen.queryByRole('article')).toBeNull();
});
