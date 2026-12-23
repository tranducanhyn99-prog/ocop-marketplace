# T62 · Kiểm thử báo cáo trên trình duyệt

Ngày 2026-12-23, PostgreSQL 17 riêng `mienviet_test` cổng 55443; máy chủ Playwright cổng 31462. Migration và seed thành công. Lệnh sau chạy Chromium trên desktop và mobile (2/2 đạt):

```sh
TEST_DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55443/mienviet_test DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55443/mienviet_test PLAYWRIGHT_PORT=31462 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- tests/e2e/phase-9.spec.ts --workers=1
```

Fixture giả: 500.000 đồng tiền hàng, hoàn 100.000 đồng từ lô của thành viên thứ hai; hoa hồng còn 12.000 đồng, đóng góp ròng hai thành viên lần lượt 300.000 và 100.000 đồng. [Desktop](desktop.png) · [Mobile](mobile.png). Kiểm thử tải XLSX và PDF qua liên kết cho cả sáu loại, kiểm tra chữ ký tệp và tên, vai trò tài chính/kho/HTX/CSKH, từ chối tải trái quyền, ngày và định dạng sai. Tệp được kiểm tra chữ ký chứ chưa tự động đọc lại nội dung XLSX/PDF; giá trị được đối chiếu trên giao diện và Vitest.

T60 #61 đang mở, PR này dựa trên #108; cần A review và kiểm tra lại cùng tám báo cáo vận hành trước nghiệm thu 14 báo cáo. Không ghi nhận review hoặc đóng Issue.

## Đối chiếu nội dung tệp · 2026-12-23

Chạy lại lệnh trên với `PLAYWRIGHT_PORT=31463`: **2/2 đạt** (desktop và mobile), PostgreSQL test riêng cổng 55443. `npm run lint` và `npm run build` đạt. Cài thư viện từ lockfile bằng `npm ci`; không cần công cụ PDF hệ thống. Fixture bổ sung kỳ đối soát với thực bán 400.000, hoa hồng 12.000 và đã chi 388.000 đồng. Mỗi lượt tải thực tế cả XLSX và PDF của sáu loại; `read-excel-file` đối chiếu các giá trị cùng dòng, `pdf-parse` đọc và đối chiếu các giá trị trong nội dung PDF. Hai thành viên có lượng giao 6 và 4, hoàn 2 từ lô thứ hai, tiền hàng ròng 300.000 và 100.000 đồng. Đồng thời kiểm tra định dạng/ngày sai, vai trò bị từ chối, kỳ không chứa đơn mẫu, loại trừ lô gian hàng khác và ẩn tiền thành viên khỏi XLSX/PDF của quản lý HTX. PDF hiện được kiểm tra sự hiện diện của giá trị, không xác nhận liên kết giá trị với từng dòng.

Đây là bổ sung bằng chứng cho sáu báo cáo B. Việc ghép, kiểm tra đủ 14 báo cáo và review độc lập của A vẫn đang chờ; không đóng Issue.
