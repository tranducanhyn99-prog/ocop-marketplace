// @vitest-environment jsdom
import { fireEvent, render } from '@testing-library/react';
import { expect, test } from 'vitest';
import { PhotoView } from '../src/app/photo-view';

test('CDN error restores the same image from localhost',()=>{
  const local='/api/product-photo?id=test';
  const remote='https://res.cloudinary.com/demo/image/upload/sample.webp';
  const view=render(<PhotoView alt="Mẫu" local={local} remote={remote} width={100} height={100}/>);
  const img=view.getByRole('img');
  expect(img.getAttribute('src')).toBe(remote);
  fireEvent.error(img);
  expect(img.getAttribute('src')).toBe(local);
  view.unmount();
});
