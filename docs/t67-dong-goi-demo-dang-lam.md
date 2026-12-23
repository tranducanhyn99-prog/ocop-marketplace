# T67 · Đóng gói demo đang triển khai

Bản này dùng dữ liệu giả lập và chỉ mở cổng trên loopback. T63 còn thiếu kịch bản và tệp giả lập; chưa ghép T65. Chưa đủ điều kiện nghiệm thu T67.

## Khởi động lại từ đầu

Cần Docker và Compose; tên dự án phải dành riêng cho bản demo. Mặc định PostgreSQL dùng cổng 55444 và ứng dụng dùng 35444; chọn cổng loopback trống khác với `MV_P0_DB_PORT` và `MV_P0_APP_PORT` khi cần. Giữ cùng các biến cho mọi lệnh Compose trong phiên. Các lệnh reset sẽ xóa dữ liệu trong DB demo này.

```bash
docker compose -p mienviet-p0 -f compose.p0.yaml up -d --build --wait
docker compose -p mienviet-p0 -f compose.p0.yaml exec -T app npm run db:migrate
docker compose -p mienviet-p0 -f compose.p0.yaml exec -T app node --import tsx scripts/demo-p0-reset.ts
```

Mở <http://127.0.0.1:35444/tim-kiem?q=com>; tài khoản và mật khẩu giả lập ở [hướng dẫn T63](t63-du-lieu-demo-dang-lam.md). Reset lại bằng lệnh cuối, sẽ xóa mọi bảng ứng dụng trong DB demo. Hiện reset chưa khôi phục thư mục tệp riêng. `docker compose -p mienviet-p0 -f compose.p0.yaml down` dừng dịch vụ và giữ volume; `down -v` xóa toàn bộ dữ liệu demo.

## Sao lưu và phục hồi thử nghiệm

Đây là thao tác phá hủy dữ liệu hiện tại của bản demo: dừng người dùng và chỉ phục hồi bản sao do chính mình tạo, lưu ngoài repository. PostgreSQL và tệp riêng phải được sao lưu cùng thời điểm khi ứng dụng đã dừng. Các lệnh Bash sau dùng đúng Compose project ở trên.

```bash
P0_BACKUP_DIR=$(mktemp -d)
docker compose -p mienviet-p0 -f compose.p0.yaml stop app
docker compose -p mienviet-p0 -f compose.p0.yaml exec -T db pg_dump -U mienviet -d mienviet_p0_demo -Fc > "$P0_BACKUP_DIR/demo.dump"
docker compose -p mienviet-p0 -f compose.p0.yaml run --rm --no-deps -T app tar -C /app -czf - .mv-private > "$P0_BACKUP_DIR/demo-private.tar.gz"
# Để phục hồi về bản sao trên, app vẫn phải dừng:
docker compose -p mienviet-p0 -f compose.p0.yaml exec -T db pg_restore -U mienviet -d mienviet_p0_demo --clean --if-exists --no-owner < "$P0_BACKUP_DIR/demo.dump"
docker compose -p mienviet-p0 -f compose.p0.yaml run --rm --no-deps -T app sh -c 'find /app/.mv-private -mindepth 1 -delete && tar -C /app -xzf -' < "$P0_BACKUP_DIR/demo-private.tar.gz"
docker compose -p mienviet-p0 -f compose.p0.yaml up -d --wait app
```

Bản sao chứa thông tin demo và phiên đăng nhập, không commit hoặc công bố. Không phục hồi archive không tin cậy. Giữ DB và tệp cùng một bản sao; không coi đây là phương án backup production.

## Kết quả 2026-12-23

- Trên Docker Engine 29/PostgreSQL 17: trước migration readiness HTTP 503; sau migration và reset HTTP 200. Dừng DB trả 503; khởi động DB lại trả 200.
- Reset hai lần trong container: 15 gian hàng, 90 sản phẩm, 200 đơn, tổng thu 10.000.000 đồng. Test `MV_TEST_P0_COMPOSE=1 npx vitest run tests/demo-compose.integration.test.ts` đạt. Playwright T63 trên app Compose đạt 26/26: tìm kiếm, đăng nhập, chọn vai trò và một ca từ chối truy cập báo cáo trên desktop/mobile.
- Đã sao lưu DB và tệp riêng giả lập, xóa bản ghi readiness và sửa tệp, rồi khôi phục; readiness và tìm kiếm đạt, nội dung tệp trở lại như bản sao. Đây là thử nghiệm cục bộ, chưa bao gồm dữ liệu hoặc tệp của T65.
- Đo cơ sở bằng `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome node scripts/benchmark-p0.mjs`: 10 lần đã làm nóng, trình duyệt cục bộ, tìm kiếm p50 64,5 ms/p95 75,3 ms; giỏ **rỗng** 36,4/43,5 ms; trang báo cáo doanh thu 44,7/54,9 ms. Chưa đo giỏ có hàng, tải đồng thời hoặc trước/sau cải thiện; không dùng số này để kết luận tối ưu hiệu năng.

## Linux VPS, Nginx và HTTPS

Chưa triển khai hoặc kiểm chứng VPS. Nếu cần bản trình diễn từ xa, trước tiên thay toàn bộ thông tin đăng nhập giả lập cố định, giới hạn truy cập tới người được phép và xem xét cấu hình bảo mật theo môi trường. Giữ PostgreSQL và ứng dụng chỉ nghe loopback; cấu hình Nginx trên máy Linux làm reverse proxy tới `127.0.0.1:35444`, dùng tên miền và chứng chỉ HTTPS hợp lệ của môi trường đó. Không công khai cấu hình demo hiện tại hoặc ghi khóa/chứng chỉ vào repository. Cần kiểm chứng HTTPS, truy cập, sao lưu và phục hồi trên VPS trước khi coi hạng mục này hoàn thành.

### Kiểm tra ghép tạm T65 ngày 2026-12-23

Trên bản ghép thử T67 `ea94d8a` với T65 `2d27a12` (chưa tích hợp vào PR), PostgreSQL test riêng 55448 và ứng dụng 35448: build đạt, 25 Vitest và 16 lượt Playwright desktop/mobile đạt. Các ca gồm tranh tồn và phản hồi thanh toán lặp qua HTTP, thu hồi quyền tài chính và giới hạn gian hàng, ba cách trả, thu hồi OCOP, hoàn tiền và xuất báo cáo. Fixture của các test được tạo riêng, không chứng minh seed T63 đủ luồng chính hay năm ngoại lệ.

Compose riêng trên cổng DB 55449 và app 35449: migrate, reset hai lần, readiness 200; kiểm đếm lần cuối 15 gian hàng, 90 sản phẩm, 200 đơn, tổng thu 10.000.000 đồng. Sao lưu, sửa một tệp riêng giả lập và xóa readiness, rồi phục hồi cả hai: nội dung tệp trở lại và readiness 200. Reset hiện không tự khôi phục tệp riêng. T65 chưa ghép chính thức; chưa đủ dữ liệu cho năm ngoại lệ, đo trước/sau hiệu năng hoặc kiểm chứng VPS.
