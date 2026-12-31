'use client';

import Link from 'next/link';
import { useState } from 'react';

export default function ContactPage() {
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState('');
  return <main className="account page-shell">
    <Link href="/">← Về trang chủ</Link>
    <h1>Liên hệ mô phỏng</h1>
    <p>Đây là kênh liên hệ dùng thử. Không có thông tin nào được gửi đi.</p>
    <p>Hãy mô tả vấn đề để xem trước nội dung yêu cầu hỗ trợ. Vui lòng chỉ dùng dữ liệu giả lập.</p>
    <form onSubmit={(event) => { event.preventDefault(); setPreview(message.trim()); }}>
      <label htmlFor="contact-message">Nội dung cần hỗ trợ</label>
      <textarea id="contact-message" required value={message} onChange={(event) => setMessage(event.target.value)} />
      <button type="submit">Xem nội dung mô phỏng</button>
    </form>
    {preview && <p role="status">Nội dung xem trước (chưa gửi): {preview}</p>}
    <p><Link href="/bo-suu-tap">Xem câu hỏi thường gặp</Link></p>
  </main>;
}
