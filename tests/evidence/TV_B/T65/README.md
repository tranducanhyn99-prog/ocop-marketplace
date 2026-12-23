# T65 — bằng chứng bước đầu

Dùng PostgreSQL test riêng: `POSTGRES_PORT=55442 POSTGRES_DB=mienviet_test docker compose -p mienviet-t54-t65 up -d --wait`. Đặt cả `DATABASE_URL` và `TEST_DATABASE_URL` thành `postgresql://mienviet:mienviet_local@127.0.0.1:55442/mienviet_test`; chạy migration, seed và build theo README. Sau đó:

```sh
npm test -- tests/checkout.test.ts tests/after-sales.test.ts tests/finance.test.ts tests/dispatch.test.ts tests/authorization.test.ts tests/google.test.ts tests/email.test.ts tests/password.test.ts tests/t29.test.ts tests/operational-reports.test.ts
npm run test:e2e -- tests/e2e/access-t65.spec.ts --workers=1
```

Ngày 2026-12-23: 57 Vitest và 2 Playwright desktop/mobile đạt; lint và build đạt. Playwright dùng Chrome cục bộ (`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome`). Ảnh kèm theo dùng dữ liệu giả.

- Bộ kiểm thử hiện có kiểm tra tranh chấp tồn, thanh toán lặp, hủy cạnh tranh bàn giao, hoàn và đối soát lặp; có các mốc hết hạn thanh toán, nhắc xác nhận và hoàn thành. Đây chủ yếu là kiểm thử hàm nghiệp vụ với PostgreSQL, không phải toàn bộ qua HTTP API.
- Bộ kiểm thử hiện có kiểm tra đăng nhập Google/email, phiên bị thu hồi, dữ liệu QR và báo cáo; Playwright mới kiểm tra phạm vi tài chính giữa hai gian hàng và quyền bị thu hồi ngay trên yêu cầu tiếp theo.
- Chưa chứng minh đầy đủ từng mốc trước/tại/sau cho xác nhận, bàn giao, OCOP và hoàn thành qua HTTP; chưa chứng minh khởi động lại tiến trình hoàn/chi trả hoặc mọi đường dẫn giấy tờ qua HTTP. Cần bổ sung trước khi coi T65 đủ nghiệm thu.
