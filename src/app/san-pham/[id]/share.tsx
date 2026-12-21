'use client';

import { useState } from 'react';

export function CopyProductLink({ canonical }: { canonical?: string }) {
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  async function prepare() {
    const url = canonical ?? window.location.origin + window.location.pathname;
    setLink(url);
    try { await navigator.clipboard.writeText(url); setCopied(true); }
    catch { setCopied(false); }
  }
  return <div><button type="button" onClick={prepare}>Sao chép liên kết</button>
    {link && <><p role="status">{copied ? 'Đã sao chép liên kết.' : 'Bạn có thể sao chép liên kết bên dưới.'}</p>
      <label>Liên kết sản phẩm<input readOnly value={link} onFocus={(event) => event.currentTarget.select()}/></label>
      <p><a href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link)} target="_blank" rel="noreferrer">Chia sẻ Facebook</a></p>
      <p><a href="https://chat.zalo.me/" target="_blank" rel="noreferrer">Mở Zalo để dán liên kết</a></p>
    </>}
  </div>;
}
