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

Ngày 2026-12-23: [log](restart-deadline.log) ghi 3/3 kiểm thử PostgreSQL 17. Mỗi lần chạy worker là một tiến trình Node mới và kết nối DB mới. Hoàn COD được gọi hai lần: một khoản hoàn 10.000 và một sự kiện; đối soát chạy hai lần: một dòng 10.000, hoa hồng 300, chi 9.700, số dư 0. Mốc xác nhận và tự hoàn thành được gọi qua hàm tác vụ thực tế trong tiến trình riêng ở trước 1 ms, đúng mốc và sau 1 ms; tương ứng đơn chỉ bị hủy hoặc hoàn thành từ đúng mốc. Thời gian chỉ được truyền từ worker kiểm thử, không thêm tham số thời gian vào API công khai. Đây là kiểm thử hàm tác vụ với tiến trình riêng, chưa phải chạy script sản xuất hay kiểm thử HTTP cho các mốc.

Tái hiện trên DB test trống, chọn cổng trống do Docker cấp:

```sh
docker run -d --rm --name mienviet-t65-restart -e POSTGRES_DB=mienviet_test -e POSTGRES_USER=mienviet -e POSTGRES_PASSWORD=mienviet_local -p 127.0.0.1::5432 postgres:17
docker port mienviet-t65-restart 5432
# Thay PORT bằng cổng vừa in; chờ PostgreSQL sẵn sàng.
export DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:PORT/mienviet_test
export TEST_DATABASE_URL="$DATABASE_URL"
npm run db:migrate
npm test -- tests/restart-t65.test.ts
npm run lint
npm run build
docker stop mienviet-t65-restart
```

Còn thiếu trước/tại/sau qua lối vào sản xuất cho giữ hàng, bàn giao và OCOP; xác nhận và hoàn thành cũng chưa chạy qua script sản xuất. Chưa bổ sung kiểm thử phiên Google/email qua HTTP. Không coi T65 hoàn tất hoặc đã review.

### Ma trận bổ sung ngày 2026-12-23

PostgreSQL 17 cô lập trên cổng 32769, DB `mienviet_test`; thời gian của tiến trình script được cố định bằng preload chỉ dành cho test, không sửa script hay API sản xuất. Mỗi lần gọi là tiến trình riêng.

| Tiêu chí | Bằng chứng | Kết quả |
| --- | --- | --- |
| Giữ hàng trước/tại/sau hạn | `tests/production-t65.test.ts`, `scripts/expire-checkout.ts` | Đạt: `held_online` trước hạn; `expired` tại và sau hạn. |
| Xác nhận trước/tại/sau hạn | Cùng tệp, `scripts/order-tick.ts` | Đạt: hủy đúng hạn và chạy lại không đổi. |
| Tự hoàn thành trước/tại/sau hạn | Cùng tệp, `scripts/settle-orders.ts complete` | Đạt: hoàn thành đúng hạn, mốc không đổi khi chạy lại. |
| OCOP trước/tại/sau hết hiệu lực | Cùng tệp, `scripts/review-ocop-orders.ts` | Đạt: chưa xử lý trước hạn, chuyển `waiting` tại hạn và giữ nguyên sau hạn. |
| Bàn giao trước/tại/sau hạn | `tests/e2e/residual-t65.spec.ts` | Đạt qua Server Action; đối chiếu sự kiện và lô xuất. |
| Phiên email qua HTTP | `tests/e2e/session-t65.spec.ts` | Đạt 2/2 desktop/mobile: đăng nhập hai trình duyệt và thu hồi cả hai phiên qua ứng dụng; tài khoản xác minh tạo qua fixture DB. |
| Phiên Google qua HTTP với provider giả | `tests/e2e/residual-t65.spec.ts` | Đạt callback, phiên và từ chối callback lặp; dùng thông tin giả. |
| Hoàn tiền và chi trả chạy lại | `tests/restart-t65.test.ts` | Đạt ở mức hàm nghiệp vụ qua tiến trình độc lập, theo log trước. |

Lệnh đã chạy: `DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:32769/mienviet_test npm run db:migrate` — đạt; `TEST_DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:32769/mienviet_test npm test -- tests/production-t65.test.ts` — 3/3 đạt. Môi trường test này chỉ chứa dữ liệu giả. Không đánh dấu T65 hoàn tất khi còn các tiêu chí chưa đạt.

`npm run lint` — đạt; `DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:32769/mienviet_test npm run build` — đạt. `DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:32769/mienviet_test TEST_DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:32769/mienviet_test PLAYWRIGHT_PORT=35991 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- tests/e2e/session-t65.spec.ts --workers=1` — 2/2 đạt; lần đầu desktop thất bại do test chưa đợi phản hồi đăng xuất, sau khi chờ thông báo máy chủ cả hai đạt.

### Hai kiểm thử còn lại ngày 2026-12-23

PostgreSQL 17 cô lập `mienviet_test`, migrate và seed; lint và build thông thường đạt. `tests/e2e/residual-t65.spec.ts` đạt **4/4** trên desktop và mobile ([log](residual-playwright.log)). Mỗi project tạo ba đơn riêng, gửi biểu mẫu bàn giao qua Server Action ở 1 ms trước, đúng và 1 ms sau hạn; xác nhận trạng thái, lô xuất, thời gian và nội dung sự kiện. Đúng hạn gồm cả mốc chính xác; sau mốc ghi trễ. Callback Google dùng state/cookie thật qua HTTP, kiểm tra phiên HttpOnly, tài khoản đã xác minh, trang tài khoản và từ chối callback lặp. Không gọi Google thật; danh tính và thông tin client đều giả.

Để tái hiện, chọn DB test riêng, migrate và seed theo hướng dẫn trước, đặt cả `DATABASE_URL` và `TEST_DATABASE_URL` vào DB đó, sau đó:

```sh
npm run lint
npm run build
sh tests/support/t65-build.sh
export T65_NOW=$(node -p 'Date.now()')
export PLAYWRIGHT_PORT=45839 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome
npm run test:e2e -- --config=playwright.t65.config.ts tests/e2e/residual-t65.spec.ts --workers=1
```

Script build kiểm thử tạm cấu hình Next để tải `google-auth-library` bên ngoài bundle, khôi phục cấu hình ngay khi kết thúc; preload trong `tests/support` thay thế bước đổi mã/xác minh token và cố định đồng hồ chỉ trong máy chủ Playwright. Không thêm nhánh xác thực vào mã sản xuất. Không chạy hai build đồng thời trong cùng checkout. Kết quả chưa phải review độc lập; PR vẫn nháp và Issue còn mở.

### 2026-12-26 · Sửa CI theo review A

Đã đồng bộ `origin/dev`, giữ lịch sử hai phía và cổng mặc định/cấu hình. Bộ mặc định bỏ riêng `residual-t65.spec.ts`; CI build giả lập rồi chạy lại tệp này bằng `playwright.t65.config.ts`. Mốc `T65_NOW` được cấp cho cả test và máy chủ; callback kiểm tra `Location`, origin Google và `redirect_uri` theo cổng. Provider và thông tin đăng nhập là giả; không gọi Google thật.

PostgreSQL 17 riêng, migrate và seed đạt. Log lượt trước ghi `npm run lint`, `npm test` (40 tệp, 128/128) và `npm run build` đạt. Lượt tiếp tục: `PLAYWRIGHT_PORT=35965 npm run test:e2e -- --workers=1` đạt 60/60; `sh tests/support/t65-build.sh` đạt; `PLAYWRIGHT_PORT=35965 npm run test:e2e -- --config=playwright.t65.config.ts --workers=1` đạt 4/4 desktop/mobile. Hai lượt dùng `DATABASE_URL` và `TEST_DATABASE_URL` trỏ DB thử riêng và Chrome cục bộ. Chờ CI GitHub và A review độc lập; chưa đóng #66.

### 2026-12-27 · Cô lập lượt quét theo review A

Các test dùng chung PostgreSQL nhưng gọi quét toàn DB với đồng hồ khác nhau: quét hoàn thành có thể chuyển fixture của tệp khác trước mốc kiểm tra; quét OCOP và hết giữ hàng cũng có nguy cơ tương tự. `vitest.config.mts` xếp sáu tệp có quét vào project tuần tự, chạy xong trước project còn lại; các tệp còn lại vẫn chạy song song. Không thay đổi các xác nhận trước/tại/sau hạn hoặc tranh chấp.

PostgreSQL 17 riêng ở cổng 55565, `mienviet_ci`; hai lượt độc lập đều tạo lại DB, migrate và seed, đặt `TEST_DATABASE_URL` tới DB đó rồi chạy `npm test -- --maxWorkers=3`: mỗi lượt **40 tệp, 132/132**. `npm run lint` và `npm run build` đạt với Node 24.12.0.

Cùng DB thử, `DATABASE_URL` và `TEST_DATABASE_URL` trỏ cổng 55565, `PLAYWRIGHT_PORT=36565`, Chrome cục bộ: `npm run test:e2e -- --workers=1` đạt **62/62** desktop/mobile. Lượt đầu chạy cấu hình T65 ngay sau build thường: 2/4, hai callback thất bại vì chưa build provider giả. Sau `sh tests/support/t65-build.sh`, `npm run test:e2e -- --config=playwright.t65.config.ts --workers=1` đạt **4/4** desktop/mobile. Chờ CI và A review lại; không coi đây là phê duyệt độc lập.
