# T65 — bằng chứng bước đầu

Dùng PostgreSQL test riêng: `POSTGRES_PORT=55442 POSTGRES_DB=mienviet_test docker compose -p mienviet-t54-t65 up -d --wait`. Đặt cả `DATABASE_URL` và `TEST_DATABASE_URL` thành `postgresql://mienviet:mienviet_local@127.0.0.1:55442/mienviet_test`; chạy migration, seed và build theo README. Sau đó:

```sh
npm test -- tests/checkout.test.ts tests/after-sales.test.ts tests/finance.test.ts tests/dispatch.test.ts tests/authorization.test.ts tests/google.test.ts tests/email.test.ts tests/password.test.ts tests/t29.test.ts tests/operational-reports.test.ts
npm run test:e2e -- tests/e2e/access-t65.spec.ts --workers=1
PLAYWRIGHT_PORT=35965 npm run test:e2e -- tests/e2e/concurrency-t65.spec.ts --workers=1
```

Ngày 2026-12-23: 57 Vitest và 2 Playwright desktop/mobile đạt; lint và build đạt. Playwright dùng Chrome cục bộ (`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome`). Ảnh kèm theo dùng dữ liệu giả.

Lần bổ sung ngày 2026-12-23: build đạt; kiểm thử HTTP mới đạt 2/2 trên cổng ứng dụng 35965, PostgreSQL 55442. Hai khách tranh một đơn vị: một yêu cầu thành công, một bị từ chối 409; hai phản hồi thanh toán đồng thời đều thành công nhưng chỉ có một đơn, giữ một đơn vị và ghi nhận 230.000 đồng một lần. Đây là kiểm thử HTTP qua Playwright, hai project chạy cùng kịch bản API.

- Bộ kiểm thử hiện có kiểm tra tranh chấp tồn, thanh toán lặp, hủy cạnh tranh bàn giao, hoàn và đối soát lặp; có các mốc hết hạn thanh toán, nhắc xác nhận và hoàn thành. Đây chủ yếu là kiểm thử hàm nghiệp vụ với PostgreSQL, không phải toàn bộ qua HTTP API.
- Bộ kiểm thử hiện có kiểm tra đăng nhập Google/email, phiên bị thu hồi, dữ liệu QR và báo cáo; Playwright mới kiểm tra phạm vi tài chính giữa hai gian hàng và quyền bị thu hồi ngay trên yêu cầu tiếp theo.
- Chưa chứng minh đầy đủ từng mốc trước/tại/sau cho xác nhận, bàn giao, OCOP và hoàn thành qua HTTP; chưa chứng minh khởi động lại tiến trình hoàn/chi trả hoặc mọi đường dẫn giấy tờ qua HTTP. Cần bổ sung trước khi coi T65 đủ nghiệm thu.

Ngày 2026-12-23 bổ sung: PostgreSQL 17 riêng cổng 40855, ứng dụng cổng 47639; migrate, seed, build và `PLAYWRIGHT_PORT=47639 npm run test:e2e -- tests/e2e/concurrency-t65.spec.ts --workers=1` đạt 4/4 desktop/mobile ([log](playwright-race-privacy.log)). Hai phiên người mua và người bán gửi hủy và bàn giao đồng thời qua Server Actions, đợi cả hai phản hồi và đối chiếu đơn, tiền đã thu, lô xuất và khoản hoàn. Kiểm tra thêm QR thanh toán thuộc chủ đơn, giấy tờ riêng chỉ chủ hồ sơ đọc được, QR truy xuất công khai và trang truy xuất không chứa mã đơn, thanh toán, email hoặc khóa tệp. Lần chạy này dùng Chrome `/usr/bin/google-chrome`; chọn cổng trống và đặt cả `DATABASE_URL` và `TEST_DATABASE_URL` vào cùng DB test như hướng dẫn trên.

Chưa chứng minh kiểm thử thời gian trước/tại/sau qua lối vào ứng dụng, khởi động lại hoàn/chi trả, hoặc đầy đủ phiên email/Google và các đường quyền còn lại. Không xem kết quả này là nghiệm thu hoàn chỉnh.
