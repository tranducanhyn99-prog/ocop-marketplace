# T66 · Năm ngoại lệ P0 trên nền T48

Ngày 26/12/2026, A kiểm tra [Issue #67](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/67) trên nhánh `feature/t66-ngoai-le-p0`, tách từ [dev c2887dc](https://github.com/tranducanhyn99-prog/ocop-marketplace/commit/c2887dc). Các phụ thuộc #45, #49, #51, #55 đã đóng. Bộ kiểm thử dùng lại dữ liệu thử và ca Playwright của A tại d311960. Không cần nhánh SEO, dữ liệu T63 hay các PR chưa merge của B.

## Cách B chạy lại

Dùng Node 24, PostgreSQL 17 riêng và Chromium. Mở PowerShell ở gốc nhánh T66. Ví dụ sau tạo DB dùng một lần trên cổng loopback còn trống. Chỉ chạy trên máy thử riêng. Không dùng DB giao dịch hay DB demo dùng chung vì tác vụ OCOP quét toàn bộ đơn.

```powershell
docker run --rm -d --name mv-a-t66-55466 -p 127.0.0.1:55466:5432 -e POSTGRES_DB=mienviet_ci -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17
$env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:55466/mienviet_ci'
$env:TEST_DATABASE_URL = $env:DATABASE_URL
$env:PLAYWRIGHT_PORT = '3266'
npm ci
npx playwright install chromium
npm run db:migrate
npm run db:seed
npm run build
npm run test:e2e -- t66.spec --workers=1 --output=test-results/verified
npm run test:e2e -- after-sales.spec short-delivery.spec --workers=1 --output=test-results/regression
docker stop mv-a-t66-55466
```

Để chạy riêng, thêm `-g T66-03 --project=mobile` sau tên tệp và thay mã ca hoặc tên project tùy ý. Nếu dùng Chrome cục bộ như A, đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` trỏ tới chrome.exe thay cho lệnh cài Chromium. Hai project dùng Desktop Chrome và Pixel 7 mô phỏng. Tài khoản, chứng nhận, lô, tuyến, phiên và giao dịch đều giả lập. Bộ thử tạo dữ liệu riêng cho từng ca. Các mốc giờ được truyền vào tác vụ quét, còn thao tác của người dùng đi qua trình duyệt.

## Kết quả và ảnh

| Ca | Điều đã kiểm tra | Desktop | Mobile |
| --- | --- | --- | --- |
| 01 · Tranh tồn | Hai phiên cùng đặt 4/5 hộp. Một HTTP 200, một 409. Một đơn COD 920.000 đ, giữ đúng 4 hộp. Khách còn lại chọn 1 hộp và xem lại 230.000 đ. | [Đạt](desktop-remaining.png) | [Đạt](mobile-remaining.png) |
| 02 · Ngoài vùng | Đổi tuyến 6 giờ sang 36 giờ. Tổng từ 550.000 đ còn 320.000 đ. Dâu còn trong giỏ, không giữ tồn và không thể đặt riêng trên tuyến này. | [Đạt](desktop-outside.png) | [Đạt](mobile-outside.png) |
| 03 · OCOP | Chặn bàn giao, nhắc 12 giờ, CSKH ghi liên hệ sau 24 giờ. Đúng 48 giờ hủy và xóa trạng thái chờ. Tab cũ gửi lại bị từ chối. Quét lại chỉ có một khoản hoàn 230.000 đ, giữ lịch sử và đơn 320.000 đ. | [Nhắc](desktop-reminder.png) · [CSKH](desktop-support.png) · [Hủy](desktop-timeout.png) | [Nhắc](mobile-reminder.png) · [CSKH](mobile-support.png) · [Hủy](mobile-timeout.png) |
| 04 · Hủy một đơn | Sau khi tạo vận đơn và trước bàn giao, hủy từ hai tab chỉ hoàn một lần 230.000 đ trong 550.000 đ đã thu chung. Đơn 320.000 đ đã bàn giao không thể tự hủy. | [Đạt](desktop-refund.png) | [Đạt](mobile-refund.png) |
| 05 · Thu hồi | Truy đúng 1 hộp lô A đã giao. Đơn đối chứng và lô B giữ nguyên. Giải mã QR thật của cả hai lô và kiểm tra cảnh báo, URL, thông tin riêng tư. | [A](desktop-recall.png) · [B](desktop-control.png) | [A](mobile-recall.png) · [B](mobile-control.png) |

Lượt đầu đạt 8/10. Hai ca QR thất bại vì URL trong mã dùng localhost còn trình duyệt dùng 127.0.0.1. Máy chủ Playwright nay nhận `MV_PUBLIC_ORIGIN` từ `baseURL`. Giữ kiểm tra chính xác cả URL trước khi mở. Cấu hình này chỉ áp dụng cho máy chủ kiểm thử.

## Kiểm tra cục bộ tại 97f7317

- Migration, seed, build, ESLint và TypeScript đạt. Dùng PostgreSQL 17, Node 24.21 và Chrome cục bộ.
- Playwright T66 đạt 10/10 trong 43,8 giây. Hồi quy hậu mãi và giao thiếu đạt 6/6 trong 14,6 giây.
- Vitest đạt 126/126 trên 38 tệp với `npm test -- --maxWorkers=1` trong DB thử riêng thứ hai `mienviet_test` đã migrate và seed.
- Chờ gửi PR, CI và B review. Chưa đóng #67, chưa tổng duyệt T68.
