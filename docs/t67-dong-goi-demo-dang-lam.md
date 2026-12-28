# T67 · Nhật ký các bản thử của B

Xem [hướng dẫn hiện hành](t67-demo.md) để chạy bản tích hợp. Các giới hạn bên dưới mô tả từng bản cũ.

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

### Kiểm tra lại ngày 2026-12-23

- T67 trước ghi bằng chứng `f61a9d4`, bao gồm T63 #117 `0ce148310998975f6286ab91e62e290e1be1b48f`; ghép tạm T65 #116 `c42965ff0100d268d88ecb4b8334b371e498898c` thành `b6e1b96d9063677c4154483c3af33cbc25bf1d77`. T65 chỉ nằm trong nhánh ghép thử, không nằm trong PR T67. Các nhánh có thể đã tiến thêm sau thời điểm này.
- Compose project mới, volume mới, Docker 29/PostgreSQL 17, cổng DB `38967`, web `45853` (chọn cổng trống): build và migrate đạt; trước migrate readiness 503, sau reset hai lần 200; dừng DB 503, bật lại 200. Vitest guard/cổng 4/4, test HTTP Compose 1/1, test reset với `MV_TEST_P0_RESET=1` 1/1; Playwright cấu hình demo trên app Compose 28/28 desktop/mobile, bao gồm giỏ 230.000 + 320.000 đồng. Lint đạt.
- Dừng app, sao lưu `pg_dump -Fc` và tar `.mv-private`, xóa readiness và sửa tệp giả lập, phục hồi cả hai theo lệnh trên: nội dung tệp khôi phục đúng và readiness 200. Test này không chứng minh reset tự khôi phục tệp.
- Bản ghép tạm: build đạt; PostgreSQL test riêng `mienviet_test`, Playwright web cổng `40553`: `npx vitest run tests/production-t65.test.ts tests/restart-t65.test.ts tests/after-sales.test.ts tests/finance.test.ts` đạt 26/26 trên DB test tạo mới; `npx playwright test tests/e2e/access-t65.spec.ts tests/e2e/concurrency-t65.spec.ts tests/e2e/refund-t54.spec.ts tests/e2e/session-t65.spec.ts` đạt 10/10. Lượt Vitest trước bị gián đoạn khi cố ý dừng DB; DB được tạo lại trước lượt đạt.

#### Đo hiệu năng lặp lại

Sau reset, dùng browser Chrome cục bộ, ứng dụng build Compose và dữ liệu demo; mỗi đường dẫn có một lượt làm nóng rồi 10 lượt điều hướng tuần tự, p50 là mẫu thứ 5, p95 là mẫu thứ 10. Giỏ có ba SKU kịch bản. Chạy lại bằng cách đặt `MV_P0_APP_PORT`, `DATABASE_URL` trỏ DB demo loopback và `PLAYWRIGHT_CHROMIUM_EXECUTABLE`, rồi `node scripts/benchmark-p0.mjs`. Ví dụ DB URL dùng đúng cổng Compose đã chọn; chỉ dùng dữ liệu giả lập.

| Lượt | Tìm kiếm p50/p95 ms | Giỏ rỗng | Giỏ 3 sản phẩm | Báo cáo doanh thu |
| --- | --- | --- | --- | --- |
| 1 | 66,6 / 70,3 | 41,2 / 49,0 | 51,0 / 55,5 | 41,9 / 51,5 |
| 2 | 93,5 / 184,5 | 50,4 / 91,2 | 48,2 / 91,0 | 70,5 / 80,2 |

Lượt 2 chạy đồng thời với build/test ghép T65 nên không phải so sánh trước/sau tối ưu. Đây là phép đo điều hướng cục bộ, mẫu nhỏ, không phải tải đồng thời hay đo toàn bộ thao tác tính giỏ/báo cáo. Chưa xác định điểm chậm thực tế cần sửa; không có thay đổi tối ưu và chưa đáp ứng tiêu chí chứng minh cải thiện trước/sau của #68. Cần đo tải đại diện, xác định nút thắt, cải thiện và so sánh trong cùng điều kiện trước nghiệm thu. Các phụ thuộc #64 và #66 còn mở, VPS/HTTPS chưa được kiểm chứng; giữ PR nháp và issue mở.

### Kiểm tra ghép cục bộ ngày 2026-12-26

Bản ghép thử `78b468c77e06d805c3c7afb9877978351f93d4cf` gồm T67 `1b9ce090563dbd6e634f049a19ebaf65a26515b6`, T63 `4f130b3811600af0f053e010d14a14021622778f` và T65 `97fe071cece952eeae22a6076afaafb4cb578032`. Các commit ghép chỉ để kiểm thử, không thuộc PR. T63 còn có thay đổi tiếp theo đang thực hiện nên kết quả không thay thế lượt xác minh cuối.

Compose project và volume mới trên loopback, PostgreSQL `58787`, app `44811`: build thành công; trước migration readiness 503, sau migration và hai lần reset 200. Dừng app, sao lưu PostgreSQL và thư mục riêng, xóa schema và sửa tệp giả lập, sau đó phục hồi: nội dung tệp khớp và readiness 200. Playwright `MV_P0_EXTERNAL=1 npx playwright test --config=playwright.demo.config.ts --workers=1` đạt 34/34 desktop/mobile trên app Compose. Log cục bộ `/tmp/t67-run-20261226-fifth.log`; các container và volume kiểm thử đã được xóa. Một lượt đầu bị chiếm cổng và một lượt thiếu biến bảo vệ DB nên chưa chạy Playwright; không tính là lượt đạt.

Sau reset, chạy `node scripts/benchmark-p0.mjs` theo thiết lập ở trên: tìm kiếm p50/p95 73,6/153,4 ms; giỏ rỗng 44,9/123,5 ms; giỏ ba sản phẩm 44,2/141,4 ms; báo cáo doanh thu 46,8/55,7 ms. Mỗi phép đo chỉ có 10 lần điều hướng tuần tự đã làm nóng. Tìm kiếm có p50 cao nhất trong lượt này, nhưng chưa phân tách thời gian DB, server và browser, chưa đo tải đồng thời; không đủ chứng cứ chọn nút thắt hay chứng minh cải thiện trước/sau. Cần profile và đo lặp trong cùng điều kiện trước khi sửa hiệu năng. #64 và #66 còn mở; chưa nghiệm thu T67.

### Xác minh tích hợp hiện hành · 2026-12-27

PR #120 `621dbd9`, T63 `fbaf264` (sau đó bổ sung assertion `e155b1e`) và T65 #116 `dbc492bb`; bản ghép thử cục bộ `d905905` chỉ dùng kiểm thử, không đưa T65 vào PR. Xung đột chỉ ở `TV/B.md`, giữ bản T67 trong bản ghép thử. Compose project và volume mới, PostgreSQL 17 cổng 56318, app 36318: build, migrate và reset hai lần đạt; Playwright demo một worker đạt 34/34 desktop/mobile. PostgreSQL test riêng 56319: build, migrate, seed; Vitest `production-t65`, `restart-t65`, `after-sales`, `finance` một worker đạt 30/30; Playwright `access-t65`, `concurrency-t65`, `refund-t54`, `session-t65` một worker đạt 10/10. Lượt Vitest mặc định chạy song song trước đó thất bại 1/30 ở `completedAt` của production sweep; thời điểm nhận được lệch khoảng một giờ. Việc các test cùng chạy sweep trên DB chung là khả năng gây nhiễu, chưa xác minh nguyên nhân; không khẳng định chạy song song ổn định.

Sau reset, benchmark Chrome cục bộ 10 điều hướng đã làm nóng: tìm kiếm p50/p95 72,3/94,5 ms, giỏ rỗng 37,6/40,9 ms, giỏ ba sản phẩm 43,7/52,2 ms, báo cáo 41,7/49,9 ms. Lượt profile kế tiếp bật `log_min_duration_statement=0` trên PostgreSQL demo riêng: 1.348 câu lệnh, p50 0,059 ms, p95 0,293 ms, tối đa 2,352 ms; tìm kiếm 53,6/69,2 ms. Đây là thời gian từng câu lệnh, không phải tổng thời gian DB cho mỗi request; logging và dao động máy ảnh hưởng số đo. Chưa phân tách được nút thắt server/browser hay chứng minh lợi ích một thay đổi, nên chưa sửa hiệu năng và chưa có so sánh trước/sau tối ưu. Chưa kiểm chứng VPS/HTTPS, review A và phụ thuộc #64/#66 còn mở.

### Kiểm tra head PR ngày 2026-12-27

Head được kiểm tra `e3a080269920643bfc16b298eda19e836bd46eef` (chứa T63 `e155b1e`; không chứa T65). Máy i5-12450H, 12 CPU logic, RAM 15 GiB, Node 24.12.0, Docker 29.10.2, PostgreSQL 17; Compose project và volume riêng trên loopback DB `55567`, app `36567`. Build, migration, hai reset, test guard/Compose 4/4 và Playwright demo 34/34 desktop/mobile với một worker đạt. Dừng app, sao lưu DB và tệp riêng, xóa schema và sửa tệp giả lập, khôi phục cả hai: tệp khớp và readiness 200 sau khi app sẵn sàng. Đây là phục hồi backup, không phải reset. Chưa thử cổng bị chiếm hoặc dừng DB trong lượt này; các lượt trước ghi ở trên.

Benchmark Chrome cục bộ, cùng seed, tuần tự 10 điều hướng đã làm nóng: tìm kiếm p50/p95 107,8/165,8 ms; giỏ rỗng 71,2/87,0; giỏ ba sản phẩm 80,2/94,6; báo cáo doanh thu 91,1/108,8. Một lượt profile riêng bật log thời gian từng câu lệnh PostgreSQL: tìm kiếm 113,3/163,1 ms, giỏ rỗng 56,4/69,9, giỏ ba sản phẩm 73,8/88,7, báo cáo 83,1/94,5; 1.348 câu lệnh, p50 0,101 ms, p95 0,799 ms, tối đa 4,201 ms. Logging, tải máy và cỡ mẫu ảnh hưởng kết quả; các câu lệnh gồm đăng nhập và thao tác chuẩn bị, không có tổng DB theo request. Chưa phân tách thời gian server và browser, chưa xác định nút thắt hay sửa tối ưu; hai lượt không phải so sánh trước/sau. Cần profile theo request và đo lại sau sửa nếu có bằng chứng.

Workflow `phase-1-ci.yml` chỉ chạy PR đích `dev`/`main`, nên PR xếp chồng #120 vào nhánh T63 không có check. Không thêm workflow trùng; sau khi T63 vào `dev`, chuyển nền PR về `dev` và chạy CI hiện có. Lượt này chưa kiểm thử T65 trên head này; chạy lại T65 và demo trên `dev` đã tích hợp sau khi #64/#66 đóng. VPS/HTTPS ngoài phạm vi kiểm tra cục bộ.
