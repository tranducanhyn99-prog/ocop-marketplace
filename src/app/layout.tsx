import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import './tai-khoan/style.css';
import './interface.css';

export const metadata = { title: 'Miền Việt' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="vi"><body>
    <header className="market-bar">
      <Link href="/" aria-label="Trang chủ Miền Việt" className="market-mark">
        <Image src="/market/logo.svg" alt="" width={40} height={38} />Miền Việt
      </Link>
      <nav aria-label="Điều hướng chính">
        <Link href="/tim-kiem" aria-label="Khám phá đặc sản">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <span>Khám phá</span>
        </Link>
        <Link href="/thong-bao" aria-label="Mở hộp thông báo">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 21h4"/></svg>
          <span>Thông báo</span>
        </Link>
        <Link href="/tai-khoan" aria-label="Mở hồ sơ cá nhân">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/></svg>
          <span>Tài khoản</span>
        </Link>
      </nav>
    </header>
    {children}
    <footer className="study-note">Miền Việt · Đồ án môn học. Dữ liệu và chứng nhận giả lập. Ảnh chỉ mang tính minh họa.</footer>
  </body></html>;
}
