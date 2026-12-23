# Miền Việt · Phase 4–6 của A

Bản tích hợp thử từ dev `da0ff86` và #92 `3dc5aeb`. Chưa nghiệm thu trước khi B sửa và review. Ảnh từ Playwright trên dữ liệu giả lập, chỉ phản ánh giao diện tại thời điểm kiểm thử.

Trên PostgreSQL 17 riêng, đặt DATABASE_URL và TEST_DATABASE_URL cùng trỏ tới mienviet_test hoặc mienviet_ci. Dùng Node 24, npm ci, npm run db:migrate, npm run db:seed. Giữ thứ tự migration 0019–0025 sau nền #92. Chạy npm run lint, npm test, npm run build và npm run test:e2e -- --workers=3. Dùng Chromium của Playwright hoặc đặt PLAYWRIGHT_CHROMIUM_EXECUTABLE trỏ tới Chrome. Ca tích hợp nằm ở [phase-456-a.spec.ts](../../../e2e/phase-456-a.spec.ts).

Ngày 2026-12-21, lint và build đạt. Vitest đạt 63/63 và Playwright đạt 22/22 lượt trên desktop và mobile. Kiểm thử riêng từng ticket nằm ở tests/tNN.test.ts.

| Ticket | Giao diện | Kiểm tra thêm |
|---|---|---|
| [T19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/20) | [Máy tính](T19-desktop.png) · [Điện thoại](T19-mobile.png) | Thử chuyển cha thành con và thêm cấp thứ tư, sau đó kiểm tra danh sách khi ẩn cha. |
| [T22](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/23) | [Máy tính](T22-desktop.png) · [Điện thoại](T22-mobile.png) | Gửi lại từ /san-pham-nhap. So sánh bản công khai trước và sau duyệt. Ảnh nhãn dùng tài nguyên mẫu cục bộ. |
| [T24](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/25) | [Máy tính](T24-desktop.png) · [Điện thoại](T24-mobile.png) | Thử gia hạn, hết hiệu lực, duyệt lại hàng địa phương và thu hồi. Chạy npm run ocop:notify hai lần. Lịch chạy đặt ngoài ứng dụng, thư giả lập trong .mv-private/mail. |
| [T26](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/27) | [Máy tính](T26-desktop.png) · [Điện thoại](T26-mobile.png) | So sánh tuyến 36 giờ với giới hạn 24 và 48 giờ, thử hàng yêu cầu chuỗi lạnh. |
| [T27](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/28) | [Máy tính](T27-desktop.png) · [Điện thoại](T27-mobile.png) | Thử xác nhận sai người, kiểm tra ảnh chỉ có trong phiên đúng quyền. Chỉ dùng ảnh mô phỏng. |
| [T29](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/30) | [Máy tính](T29-desktop.png) · [Điện thoại](T29-mobile.png) | Mở từ kho hoặc QR khi chưa đăng nhập, kiểm tra mã sai và lô cách ly. Bộ đếm ghi lượt xem trang, không định danh thiết bị. |
| [T31](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/32) | [Máy tính](T31-desktop.png) · [Điện thoại](T31-mobile.png) | Chọn hộp 500 g, chọn tỉnh và cập nhật số lượng. Kiểm tra khi vượt tồn và khi không có tuyến. |
| [T33](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/34) | [Máy tính](T33-desktop.png) · [Điện thoại](T33-mobile.png) | Thử đổi tỉnh giao và bỏ bộ lọc khi rỗng. Điểm và số bán dùng dữ liệu mẫu có nhãn. Khi đồng bộ #90 kiểm tra trùng hợp đồng GET /api/tim-kiem. |
| [T35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/36) | [Máy tính](T35-desktop.png) · [Điện thoại](T35-mobile.png) | Thử lưu hai lần, đổi người dùng và trả lời sai shop. Chạy npm run test:e2e -- phase-456-a để xem luồng tích hợp. |

Ảnh nhãn dùng bộ mẫu cục bộ. Tệp riêng và thư nhắc OCOP giả lập nằm ngoài public. Lệnh gửi nhắc chạy thủ công trong demo. Việc quét bằng camera thật và dịch vụ đám mây chưa được kiểm tra.
