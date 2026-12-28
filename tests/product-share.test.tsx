// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { CopyProductLink } from '../src/app/san-pham/[id]/share';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('passes the canonical product URL directly to the native share chooser', async () => {
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal('navigator', { share });
  const canonical = 'https://example.org/san-pham/san-vat';
  render(<CopyProductLink canonical={canonical} />);
  fireEvent.click(screen.getByRole('button',{name:'Chia sẻ qua ứng dụng'}));
  await waitFor(() => expect(share).toHaveBeenCalledWith({url:canonical}));
});

it('offers the canonical link and Facebook sharing when native share is unavailable', async () => {
  vi.stubGlobal('navigator', {});
  const canonical = 'https://example.org/san-pham/san-vat';
  render(<CopyProductLink canonical={canonical} />);
  fireEvent.click(screen.getByRole('button',{name:'Chia sẻ qua ứng dụng'}));
  expect(screen.getByLabelText('Liên kết sản phẩm')).toHaveProperty('value',canonical);
  expect(screen.getByRole('link',{name:'Chia sẻ Facebook'}).getAttribute('href')).toBe(
    'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(canonical),
  );
});
