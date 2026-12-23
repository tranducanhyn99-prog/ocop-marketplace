'use client';

import { useEffect, useRef } from 'react';
import { countView } from './view';

export function VisibleProduct({product}:{product:string}) {
  const sent = useRef(false);
  useEffect(() => {
    function record() {
      if (sent.current || document.visibilityState !== 'visible') return;
      sent.current = true;
      void countView(product,crypto.randomUUID()).catch(() => { sent.current = false; });
    }
    record();
    document.addEventListener('visibilitychange',record);
    return () => document.removeEventListener('visibilitychange',record);
  }, [product]);
  return null;
}
