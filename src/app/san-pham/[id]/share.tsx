'use client';

import { useState } from 'react';

export function CopyProductLink({ canonical }: { canonical?: string }) {
  const [link, setLink] = useState('');
  const [copied, setCopied] = useState(false);
  const productUrl = () => canonical ?? window.location.origin + window.location.pathname;
  async function prepare() {
    const url = productUrl();
    setLink(url);
    try { await navigator.clipboard.writeText(url); setCopied(true); }
    catch { setCopied(false); }
  }
  async function share() {
    const url = productUrl();
    if (navigator.share && (!navigator.canShare || navigator.canShare({url}))) {
      try {
        await navigator.share({url});
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    setCopied(false);
    setLink(url);
  }
  return <div><button type="button" onClick={share}>Chia sẻ qua ứng dụng</button>{' '}<button type="button" onClick={prepare}>Sao chép liên kết</button>
    {link && <><p role="status">{copied ? 'Đã sao chép liên kết.' : 'Bạn có thể sao chép liên kết bên dưới.'}</p>
      <label>Liên kết sản phẩm<input readOnly value={link} onFocus={(event) => event.currentTarget.select()}/></label>
      <p><a href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link)} target="_blank" rel="noreferrer">Chia sẻ Facebook</a></p>
    </>}
  </div>;
}
