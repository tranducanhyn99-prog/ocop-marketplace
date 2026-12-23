# T63 · Dữ liệu demo đang triển khai

Chỉ dùng dữ liệu giả lập. Đây chưa phải bộ nghiệm thu P0: chưa có đủ kịch bản thường và năm ngoại lệ, chưa khôi phục tệp riêng và ảnh mẫu, chưa kiểm tra đầy đủ quyền theo từng phạm vi và chưa tích hợp T65. Không sử dụng bộ này làm bằng chứng hoàn thành ticket.

## Chạy thử cục bộ

Cần Node 24 và Docker. Lệnh reset xóa toàn bộ bảng ứng dụng trong DB dành riêng `mienviet_p0_demo`; không đưa dữ liệu thật vào DB này. Tên Compose và cổng sau dành riêng cho thử nghiệm này.

```bash
npm ci
POSTGRES_DB=mienviet_p0_demo POSTGRES_PORT=55444 docker compose -p mienviet-t63 up -d --wait
export APP_ENV=demo POSTGRES_DB=mienviet_p0_demo DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55444/mienviet_p0_demo
npm run db:migrate
node --import tsx scripts/demo-p0-reset.ts
MV_TEST_P0_RESET=1 npx vitest run tests/demo-p0.integration.test.ts tests/demo-p0-guard.test.ts
npm run build
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npx playwright test -c playwright.demo.config.ts
```

Tài khoản giả lập `demo-buyer@example.org`, mật khẩu giả lập `MienViet-demo-2026`. Bộ test reset DB **hai lần**. Dừng DB bằng `docker compose -p mienviet-t63 down`; chỉ dùng `down -v` nếu muốn xóa toàn bộ dữ liệu demo.

Kiểm tra ngày 2026-12-23: reset hai lần cùng 15 gian hàng, 90 sản phẩm, 200 đơn, tổng thu 10.000.000 đồng và không có chênh lệch giữa lượng nhận, tồn, xuất trong dữ liệu mẫu. Playwright đã kiểm tra tìm kiếm và đăng nhập trên desktop và mobile; ảnh nằm trong `tests/evidence/TV_B/T63`. Đây không phải kiểm thử luồng đặt hàng, thanh toán, quyền hoặc ngoại lệ.

Playwright bổ sung `tests/demo-e2e/roles.spec.ts`: 24 lượt desktop/mobile đạt cho khách chưa đăng nhập, chọn đủ 11 vai trò tài khoản và từ chối người mua tải báo cáo tài chính. Kiểm tra này chưa thay thế kiểm thử vượt quyền theo gian hàng/HTX hoặc T65.

## Tiến độ 2026-12-23

Seed có thêm SKU `KICH-BAN-DAU`, `KICH-BAN-CA-PHE`, `KICH-BAN-MAT-ONG` (230.000/120.000/200.000 đồng), `KICH-BAN-TRANH-TON` (5 hộp) và tuyến 6/36 giờ. Guard yêu cầu `POSTGRES_PORT` khớp URL loopback; có thể chọn cổng rảnh thay vì chiếm cổng 55444. Kiểm tra hai lần reset và giá/tồn trên PostgreSQL Compose riêng đạt 3/3 Vitest. Chưa chứng minh checkout hoặc năm ngoại lệ và chưa reset tệp riêng; đây vẫn là dữ liệu đang triển khai.

Build và lint đạt; Playwright `tests/demo-e2e/scenario.spec.ts` đạt 2/2 trên Chrome desktop/mobile, kiểm tra giỏ từ ba sản phẩm seed có hai tổng 230.000 và 320.000 đồng. Ảnh tại `tests/evidence/TV_B/T63/scenario/`. Lần chạy dùng Compose project `mienviet-t63-51067`, DB loopback cổng 51067; `PLAYWRIGHT_PORT` chọn cổng loopback rảnh. Kiểm thử chỉ mới tới bước xem đơn dự kiến, chưa đặt hoặc thanh toán.

```bash
APP_ENV=demo POSTGRES_DB=mienviet_p0_demo POSTGRES_PORT="$DB_PORT" DATABASE_URL="postgresql://mienviet:mienviet_local@127.0.0.1:$DB_PORT/mienviet_p0_demo" MV_TEST_P0_RESET=1 npx vitest run tests/demo-p0.integration.test.ts tests/demo-p0-guard.test.ts
APP_ENV=demo POSTGRES_DB=mienviet_p0_demo POSTGRES_PORT="$DB_PORT" DATABASE_URL="postgresql://mienviet:mienviet_local@127.0.0.1:$DB_PORT/mienviet_p0_demo" PLAYWRIGHT_PORT="$APP_PORT" PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npx playwright test -c playwright.demo.config.ts tests/demo-e2e/scenario.spec.ts --workers=1
```
