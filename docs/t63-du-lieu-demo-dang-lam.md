# T63 · Dữ liệu demo đang triển khai

Chỉ dùng dữ liệu giả lập. Đây chưa phải bộ nghiệm thu P0: chưa có đủ kịch bản thường và năm ngoại lệ, chưa khôi phục tệp riêng và ảnh mẫu, chưa kiểm tra đầy đủ quyền theo từng phạm vi và chưa tích hợp T65. Không sử dụng bộ này làm bằng chứng hoàn thành ticket.

## Chạy thử cục bộ

Cần Node 24 và Docker. Lệnh reset xóa toàn bộ bảng ứng dụng trong DB dành riêng `mienviet_p0_demo`; không đưa dữ liệu thật vào DB này. Tên Compose và cổng sau dành riêng cho thử nghiệm này.

```bash
npm ci
POSTGRES_DB=mienviet_p0_demo POSTGRES_PORT=55444 docker compose -p mienviet-t63 up -d --wait
export APP_ENV=demo POSTGRES_DB=mienviet_p0_demo POSTGRES_PORT=55444 DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55444/mienviet_p0_demo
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

## Kiểm tra bổ sung 2026-12-23

Trên nhánh PR #117 tại gốc `0ce1483`, dùng Compose `mienviet-t63-53547`, PostgreSQL loopback cổng 53547 và ứng dụng cổng 53548. Migration, build, lint và 6/6 Vitest reset/guard đạt; reset hai lần vẫn có 15 gian hàng, 90 sản phẩm, 200 đơn và 10.000.000 đồng thu. Bộ Playwright `scenario.spec.ts` và `exceptions.spec.ts` chạy nối tiếp 4/4 desktop/mobile. [Ảnh và JSON từng lần](../tests/evidence/TV_B/T63/2026-12-23/).

- Ba SKU seed đặt chung VietQR 550.000 đồng; màn hình cho thấy đã thu riêng 230.000 và 320.000 đồng. Sau khi chủ gian hàng xác nhận đơn tươi và tạo vận đơn, khách hủy riêng, thấy hoàn 230.000 đồng và đơn thường vẫn đã thu 320.000 đồng.
- Hai tài khoản seed dự kiến cùng mua 4 trong 5 hộp: API trả một 200 và một 409, lần thua báo còn 1. Tuyến 36 giờ loại dâu và còn tổng 320.000 đồng. Đây là kiểm tra API, chưa phải toàn bộ thao tác và hậu điều kiện UI theo T66.
- Tệp nguồn gốc giả lập cố định được phục hồi nếu thiếu; không xóa các tệp khác. Guard từ chối thư mục hoặc tệp symlink và tệp trùng tên không nhận diện. Ảnh mẫu công khai vẫn là tài nguyên ứng dụng, chưa có reset tổng quát cho tệp do người dùng tạo.

**Chưa hoàn tất T63:** cần chuẩn bị và chứng minh ca OCOP hết hiệu lực, thu hồi lô A/B; bổ sung đối chứng và hậu điều kiện còn thiếu cho ba ca đã thử, kiểm tra phạm vi vai trò, và kiểm tra phục hồi toàn bộ tệp demo theo phạm vi thống nhất. Không coi bằng chứng trên là nghiệm thu năm ngoại lệ.

## OCOP, thu hồi và phục hồi tệp · 2026-12-23

Trên PostgreSQL Compose riêng cổng 56391, ứng dụng cổng 56392, `tests/demo-e2e/recall-expiry.spec.ts` đạt 2/2 desktop/mobile. Reset tạo chứng nhận OCOP hết hạn kèm một đơn đang vận chuyển và hai đơn đã hoàn tất đối chứng. Chạy `scripts/review-ocop-orders.ts`: chỉ đơn đang vận chuyển nhận `shipping_notice`, người mua thấy thông báo; hai đơn đã hoàn tất giữ nguyên. Với SKU `KICH-BAN-THU-HOI`, lô A có hai đơn và lô B có một đơn. Người bán thu hồi A qua giao diện; chỉ hai đơn A có hồ sơ thu hồi, A cách ly và trang truy xuất cảnh báo; B cùng đơn của B không bị ảnh hưởng. [Bằng chứng desktop](../tests/evidence/TV_B/T63/2026-12-23/desktop-recall-expiry.json) · [mobile](../tests/evidence/TV_B/T63/2026-12-23/mobile-recall-expiry.json). Script rà OCOP là tác vụ máy chủ, không phải API HTTP; thao tác thu hồi qua server action thực.

Vitest reset/guard/tệp đạt 7/7: hai lần đối chiếu, phục hồi tệp nguồn gốc bị xóa bằng lệnh reset thật trong thư mục tạm, giữ tệp khác; từ chối tệp trùng tên không nhận diện và cấu hình production trước khi sửa DB; từ chối symlink. Phạm vi phục hồi chỉ gồm tệp nguồn gốc seed cố định; ảnh mẫu thuộc mã ứng dụng. Các tệp người dùng tạo không được reset hoặc phục hồi tổng quát. Chưa kiểm tra đầy đủ quyền theo phạm vi hay T65; T63 vẫn đang làm, chưa yêu cầu review.

## Phạm vi tệp được duyệt

Reset chỉ tạo lại tệp fixture `.mv-private/files/mienviet-p0-demo-origin.txt` với nội dung giả lập cố định nếu tệp bị thiếu; nếu nội dung khác hoặc là symlink, lệnh từ chối. Ảnh mẫu là tài nguyên đi kèm mã nguồn. Các tệp do người dùng tạo, kể cả tệp tải lên, nằm ngoài phạm vi phục hồi: reset không sửa hoặc xóa chúng và không khôi phục chúng từ bản sao lưu. Cần sao lưu và phục hồi riêng nếu muốn giữ dữ liệu người dùng. Reset xóa toàn bộ bảng ứng dụng trong DB demo, vì vậy các tham chiếu DB tới tệp người dùng cũng bị xóa dù tệp vật lý vẫn còn. Không dùng DB có dữ liệu cần giữ.

## Kiểm tra tiếp 2026-12-26

Trên DB Compose cô lập `mienviet-t63-resume-56471` cổng 56471, migrate và build đạt; Vitest reset/guard đạt 4/4, bao gồm giữ nguyên nội dung tệp người dùng trong thư mục tạm qua reset thật. Playwright bộ hiện có đạt 32/32 desktop/mobile, một worker. `shop-scope.spec.ts` chạy riêng đạt 2/2: Seller của HTX thứ nhất gọi API quyền gian hàng của mình được 200 và gồm `shop:manage`, gọi gian hàng thứ hai được 404. Đây là một cặp phạm vi, chưa chứng minh mọi vai trò.

**Còn thiếu trước bàn giao:** seed chưa tạo đơn OCOP hết hạn trước bàn giao để chứng minh các mốc 12, 24 và 48 giờ; bằng chứng đơn đang vận chuyển ở trên không thay thế được. Chưa hoàn tất bảng kiểm đếm chi tiết và đối chứng đầy đủ theo yêu cầu review. Không coi lần chạy này là nghiệm thu T63.

## Đối chiếu OCOP trước bàn giao · 2026-12-26

Trên PostgreSQL 17 Compose riêng cổng 56489, sau mỗi trong hai lần reset: 10 HTX, 5 cơ sở độc lập, 10 tỉnh/thành, 90 sản phẩm, 200 đơn, 91 lô; nhập 8.908, tồn vật lý 8.709, đã xuất 199, giữ 1; không lô nào lệch giữa nhập và tồn cộng xuất. Tổng thu giả lập 10.000.000 đồng. Vai trò: khách chưa đăng nhập và 11 vai trò tài khoản được kiểm tra qua `roles.spec.ts`; đây không chứng minh đầy đủ quyền theo mọi phạm vi.

Đơn `KICH-BAN-OCOP-HET-HAN` mới ở `allocated`, chưa bàn giao, đã thu giả lập 50.000 đồng và giữ 1 trong lô cách ly; đơn đã hoàn tất cùng SKU là đối chứng. `tests/demo-p0.integration.test.ts` reset rồi gọi `reviewOcopOrders` với đồng hồ truyền trực tiếp: 0 giờ `waiting`, 12 giờ `reminder`, 24 giờ `support`, 48 giờ hủy; quét lặp chỉ có một hoàn 50.000 đồng. Số lượng trừ giữ của lô đổi từ 97 lên 98, tồn vật lý 98 không đổi; lô vẫn cách ly nên không có nghĩa là được bán. Đơn đã hoàn tất cùng SKU giữ nguyên trạng thái, số thu và trạng thái OCOP. Thời điểm kiểm thử cố định `2026-01-15T00:00:00Z`, không chờ thời gian thực.

Tại thời điểm kiểm tra 2026-12-26, trước khi tích hợp T48, sau hủy trường `ocopStage` vẫn là `support`: chưa đạt kỳ vọng xóa trạng thái chờ. Kiểm tra đối chiếu độc lập bằng mã T48 #109 tại `a29fde3` trong thư mục tạm, chép fixture và kiểm thử T63 vào, migrate DB riêng cổng 56491: cùng kiểm thử đạt, tại 48 giờ `ocopStage` là null. Đây là bằng chứng tích hợp tạm, T48 chưa vào nhánh này; không coi T63 hiện tại đã có sửa T48 hoặc lịch sử liên hệ của T48.

Tái hiện trên máy sạch bằng các lệnh ở đầu tài liệu, chọn cổng DB rảnh; chạy thêm `MV_TEST_P0_RESET=1 npx vitest run tests/demo-p0.integration.test.ts tests/demo-p0-guard.test.ts` với các biến môi trường demo đã xuất. Kiểm thử sẽ reset DB hai lần và một lần nữa cho OCOP. Các thao tác đặt hàng, hủy, tranh tồn, tuyến, thu hồi và quyền có trong các tệp `tests/demo-e2e/`; chạy một worker như lệnh trên. Các kiểm thử này chứng minh những phần đã mô tả, chưa thay thế toàn bộ luồng giao diện và đối chứng T64/T65/T66. T63 còn phụ thuộc kiểm tra lại sau tích hợp T48 và review A; không đánh dấu hoàn tất.

Lần chạy này: lint và build đạt; Vitest reset/guard 5/5 đạt. Playwright một worker: lượt đầu 32/34 đạt, hai ca thu hồi thất bại vì kiểm thử cũ còn kỳ vọng hai đơn hoàn tất; sau cập nhật đối chứng, chạy lại riêng desktop/mobile đạt 2/2. Không khẳng định có một lượt 34/34 sau sửa.

## Xác minh sau khi tích hợp T48 · 2026-12-27

Trên head PR #117 `fbaf264` đã chứa `dev` `c2887dc`, PostgreSQL 17 Compose riêng cổng 56317: migration và Vitest `tests/demo-p0.integration.test.ts tests/demo-p0-guard.test.ts` đạt 5/5. Bổ sung assertion trực tiếp: sau hai lần quét tại đúng 48 giờ, đơn seed bị hủy và `ocopStage` bằng null; một hoàn 50.000 đồng, tồn khả dụng và đơn đối chứng được kiểm tra trong cùng test. Đây là kiểm tra đồng hồ giả lập, không phải chờ 48 giờ thực. Review A và các điều kiện nghiệm thu khác vẫn còn.

## Review A · 2026-12-27

Kiểm thử phục hồi dùng `pathToFileURL` cho loader `tsx` để Node nhận URL hợp lệ trên Windows. Trên Linux, Node 24.12 và PostgreSQL 17 riêng cổng 55563: migration, lint, build và 8/8 Vitest reset/guard/tệp đạt. Sau hai lượt quét đúng 48 giờ, `ocopStage` và `ocopSince` đều null, đơn bị hủy, đúng một khoản hoàn 50.000 đồng; tồn cùng SKU và đơn hoàn tất đối chứng được đối chiếu.

Kiểm thử symlink cần quyền tạo liên kết tượng trưng: Windows có thể trả `EPERM` nếu tài khoản hoặc cấu hình máy không cho phép. Không bỏ qua âm thầm: chạy `npx vitest run tests/demo-p0-files.test.ts` trên Linux để kiểm tra từ chối symlink thư mục/tệp và giữ nguyên đích. Chưa chạy lại trên Windows cho commit này; A đã báo thử riêng sửa loader đạt 5/5 trên Windows, và đã gặp `EPERM` ở test symlink.

Sau reset trên cùng DB riêng, `PLAYWRIGHT_PORT=36563 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npx playwright test -c playwright.demo.config.ts --workers=1` đạt 34/34 desktop/mobile trên Linux.
