# Miền Việt

*Tinh hoa địa phương, kết nối mọi miền*

Miền Việt là đồ án sàn thương mại điện tử kết nối người mua với hợp tác xã (HTX) và đơn vị trực tiếp sản xuất đặc sản địa phương. Người mua có thể kiểm tra chứng nhận OCOP, xem nguồn gốc theo lô và biết trước mỗi lần nhận hàng sẽ phải trả bao nhiêu.

[Đặc tả và phân công](SPEC.md) · [Tiến độ A](TV/A.md) · [Tiến độ B](TV/B.md) · [GitHub Issues](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1)

[Ảnh công khai, Cloudinary và chế độ không có Internet](docs/cloudinary-local.md)

## Trình diễn P0

1. [Khởi động, sao lưu và khôi phục bằng Docker Compose](docs/t67-demo.md).
2. [Phiếu tổng duyệt T68 để A và B điền](docs/t68-phieu-tong-duyet.md) · [Kịch bản theo vai trò và 14 báo cáo](docs/t68-tong-duyet.md).
3. [Kết quả đo và minh chứng trên desktop, mobile](tests/evidence/TV_A/T67-T68/README.md).

## Bắt đầu cùng nhóm

Hai thành viên cùng làm full-stack theo tính năng. Mỗi người phụ trách 34 ticket trong 10 phase và review phần của người còn lại.

| Thành viên | Việc có thể bắt đầu ngay | Kết quả đầu tiên | Nhật ký |
| --- | --- | --- | --- |
| A | [T01 · Thiết kế nhận diện Miền Việt](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/2) | Bộ thành phần để hai người dùng chung khi thiết kế | [TV/A.md](TV/A.md) |
| B | [T03 · Khởi tạo ứng dụng và Docker](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) | Trang kiểm tra kết nối Next.js → PostgreSQL | [TV/B.md](TV/B.md) |

1. Đọc [quy tắc làm việc](SPEC.md#quy-tắc-làm-việc) và chọn ticket đã hết phụ thuộc. Kiểm tra mục **Blocked by** trên GitHub trước khi nhận.
2. Tự nhận Issue con bằng tài khoản GitHub của mình. Ghi nhánh, mục tiêu và trạng thái vào nhật ký cá nhân.
3. Thực hiện trọn tính năng, kiểm thử và gửi người còn lại review. Cập nhật kết quả và việc tiếp theo trong nhật ký trước khi bàn giao.

## Quy tắc nhánh Git

Đồng bộ và làm việc từ `dev`. Đẩy mã nguồn và tài liệu lên `origin/dev`. Pull request của từng ticket cũng chọn `dev` làm nhánh đích.

**Không push trực tiếp lên `main`.** Chỉ merge PR từ `dev` của chính repo này sau khi [kiểm tra nguồn PR](.github/workflows/main-pr-source.yml) và CI đạt. Theo [quy trình review](SPEC.md#nhánh-kiểm-thử-và-review), người merge cần ít nhất một người khác duyệt, trừ khi người trực tiếp merge là chủ repo `tranducanhyn99-prog`.

Chủ repo có thể tự merge trên GitHub hoặc dùng [lệnh PowerShell](scripts/merge-dev-to-main.ps1) với GitHub CLI đã đăng nhập. Thay `70` bằng số PR thực tế. Lệnh đầu chỉ kiểm tra, lệnh sau thực hiện merge.

```powershell
./scripts/merge-dev-to-main.ps1 -Number 70
./scripts/merge-dev-to-main.ps1 -Number 70 -Merge
```

Bảo vệ nhánh `main` trên GitHub yêu cầu PR, kiểm tra nguồn `dev` cùng repo và review. Ngoại lệ của chủ repo chỉ áp dụng cho review.

## Chạy nền ứng dụng Phase 1

Cần Node.js 24, npm và Docker Compose. T03 chạy bằng Next.js App Router, TypeScript, PostgreSQL 17 và Drizzle với dữ liệu mẫu cục bộ. Giữ cấu hình thực và bí mật bên ngoài Git. Lần đầu, sao chép [`.env.example`](.env.example) thành `.env.local` nếu chưa có tệp này. Dùng một tệp cho Next.js, DB phát triển, OTP giả lập, Google OAuth, ảnh và cấu hình thanh toán thử. Sau khi chỉnh sửa, khởi động lại ứng dụng. Giữ `.env.test.local` và `.env.demo` riêng cho các lệnh kiểm thử và đặt lại dữ liệu. Không đưa khóa thật vào mẫu.

```text
npm ci
docker compose -p mienviet-dev --env-file .env.local up -d --wait
npm run db:migrate
npm run db:seed
npm run dev
```

Mở <http://127.0.0.1:3000/technical> hoặc <http://127.0.0.1:3000/api/health/ready>. API trả `200` khi đọc được bản ghi giả lập và `503` nếu PostgreSQL hoặc bản ghi chưa sẵn sàng. Có thể dừng DB với `docker compose -p mienviet-dev --env-file .env.local stop db` để kiểm tra ca lỗi, rồi khởi động lại bằng lệnh `up` ở trên. [Hợp đồng OpenAPI](docs/openapi.yaml)

### Kiểm thử tích hợp với PostgreSQL

Sao chép `.env.test.example` thành `.env.test.local`. Compose dùng dự án `mienviet-test` với cơ sở dữ liệu `mienviet_test` ở cổng `55433`. Trong một terminal riêng, chọn tệp cấu hình cho migration và seed.

- PowerShell dùng `$env:MIENVIET_ENV_FILE = '.env.test.local'`.
- Bash dùng `export MIENVIET_ENV_FILE=.env.test.local`.

Chạy từ thư mục gốc.

```text
docker compose -p mienviet-test --env-file .env.test.local up -d --wait
npm run db:migrate
npm run db:seed
npm test
npm run lint
npm run build
docker compose -p mienviet-test --env-file .env.test.local stop db
```

Vitest đọc URL từ `.env.test.local` hoặc biến `TEST_DATABASE_URL` do CI cung cấp. Khi dùng service container, truyền URL của PostgreSQL test qua `DATABASE_URL` cho migration và seed, rồi qua `TEST_DATABASE_URL` cho Vitest. GitHub Actions chạy lint, Vitest, build và Playwright. Sau migration, seed và build, chạy `npx playwright install chromium` rồi `npm run test:e2e`. Playwright đọc `.env.test.local` nếu chưa có `DATABASE_URL`, tự mở bản build ở cổng 3100 và kiểm tra trên desktop lẫn mobile. Có thể đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` để dùng Chrome cục bộ.

### Demo kỹ thuật Phase 1 (T06)

Demo dùng PostgreSQL riêng ở cổng `55434`, danh mục/ảnh mẫu đi kèm ứng dụng và bản ghi readiness có thể reset. Không cần Cloudinary, Google hay dữ liệu thật. Dùng tên tệp riêng để không ghi đè cấu hình dev/test.

```bash
test -f .env.phase1-demo.local || cp .env.demo.example .env.phase1-demo.local
docker compose -p mienviet-phase1-demo --env-file .env.phase1-demo.local up -d --wait
MIENVIET_ENV_FILE=.env.phase1-demo.local npm run db:migrate
node --env-file=.env.phase1-demo.local --import tsx scripts/demo-reset.ts
node --env-file=.env.phase1-demo.local node_modules/next/dist/bin/next dev --port 3001
```

Mở <http://localhost:3001> và `/technical`. Reset chỉ khôi phục bản ghi kỹ thuật của Phase 1, không xóa bảng tài khoản hay tệp riêng của các phase sau. Lệnh từ chối chạy nếu môi trường, tên DB hoặc địa chỉ DB demo không khớp. Để kiểm tra reset lặp và các ca từ chối, chạy `node --env-file=.env.phase1-demo.local --import tsx scripts/check-demo-reset.ts`. Dừng máy chủ dev, chạy `npm run build` và `node --env-file=.env.phase1-demo.local node_modules/@playwright/test/cli.js test tests/e2e/phase-1.spec.ts` để kiểm tra trình duyệt Phase 1 trên DB demo.

## Bản demo P0

HTX đăng ký gian hàng, liên kết thành viên, công bố sản phẩm và nhập lô. Người mua tìm đặc sản, đặt hàng, nhận hàng và quét QR. HTX đối chiếu doanh thu từng thành viên từ lô thực xuất.

Ví dụ, khách mua dâu tây, cà phê và mật ong của cùng một HTX. Dâu tây cần giao nhanh nên được tách thành đơn 230.000 đồng. Hai mặt hàng còn lại giao chung với giá 320.000 đồng. Khách có thể trả trực tuyến một lần 550.000 đồng hoặc thanh toán riêng từng đơn. P0 dùng dữ liệu và dòng tiền mô phỏng.

## Tra cứu tài liệu

| Khi cần | Mở |
| --- | --- |
| Xem phạm vi, người phụ trách, phụ thuộc và điều kiện hoàn thành | [SPEC.md](SPEC.md) |
| Xem 36 lượt phối hợp giữa hai thành viên | [Kế hoạch song song](docs/ke-hoach-p0-hai-thanh-vien.md) |
| Tra quy tắc kinh doanh và giới hạn P0/P1 | [Phạm vi MVP](docs/pham-vi-mvp.md) và [thuật ngữ](GLOSSARY.md) |
| Thiết kế màn hình hoặc chuẩn bị trình diễn | [Nhận diện, giao diện và kịch bản demo](docs/thiet-ke-va-ke-hoach-trien-khai.md) |
| Làm việc với Next.js full-stack, Drizzle, PostgreSQL và Docker | [Kiến trúc hệ thống](docs/kien-truc-he-thong.md) và [các quyết định kiến trúc](docs/adr/) |
| Tìm căn cứ cho yêu cầu nghiệp vụ | [Tài liệu khảo sát](docs/khao-sat-ocop/00-doc-truoc.md) |

### Tài khoản demo

Mở [/tai-khoan](http://127.0.0.1:3000/tai-khoan) sau khi chạy migration. Đăng ký bằng email giả và mật khẩu từ 8 ký tự. Mở đường dẫn tương đối trong thư mới tại `.mv-private/mail` trên cùng máy chủ, xác nhận rồi đăng nhập. Dùng `?next=/` để trở về sàn. Không chia sẻ thư hoặc phục vụ thư mục riêng qua HTTP. Chỉ dùng dữ liệu giả. Đặt MV_HTTPS=1 trên máy chủ HTTPS. bcryptjs xử lý mật khẩu, google-auth-library dành cho OAuth, PostgreSQL giữ mã băm của phiên có thể thu hồi.

T11 dùng GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET và GOOGLE_REDIRECT_URI (ví dụ http://127.0.0.1:3000/api/google) cấu hình riêng phía máy chủ. Đăng ký đúng URL callback ở Google. CI thay thế bước đổi mã bằng danh tính giả. Không tự nối danh tính với tài khoản mật khẩu trùng email.

T13–T15 dùng /ban-hang và /kiem-duyet. Dùng ảnh PNG/JPEG và tài liệu TXT/PDF giả lập dưới 400 KB mỗi tệp. Để thử duyệt trên PostgreSQL demo, tạo hai tài khoản đã xác minh khác chủ hồ sơ. Trong bảng mv_user, người quản lý DB đặt platform cho từng tài khoản bằng Moderator hoặc Admin. Đây là cấu hình test tạm thời chờ tích hợp T08/T10. Chỉ Moderator xử lý hồ sơ mới, chỉ Admin giải quyết yêu cầu xem xét lại. Quyết định lưu trong mv_event. Bản đã duyệt được tham chiếu bởi mv_shop.

### Phân quyền, địa chỉ và OTP Phase 2

Mở `/khong-gian` sau đăng nhập để chọn một vai trò đã cấp. API `/api/gian-hang/<id>/quyen` và điều hướng của không gian dùng cùng phạm vi đang chọn, không cộng quyền từ vai trò khác. Quyền nhân viên bị thu hồi có hiệu lực ở yêu cầu kế tiếp; quản trị hệ thống có thể xem nhật ký từ không gian của mình. Quyền nguồn vẫn đến từ dữ liệu tài khoản, chủ gian hàng và lời mời nhân viên hiện có.

Mở `/dia-chi` với vai trò Customer. Chỉ đặt `MV_DEMO_OTP=1` trong môi trường demo/test với số giả lập: mã được trả cho người dùng đang thao tác, không có SMS thật. Mã hết hạn sau 5 phút và cho một lần thử; tạo mã cho số mới không giữ xác minh của số cũ.

Sau khi migrate và seed DB test, build rồi chạy `npm run test:e2e -- tests/e2e/phase-2.spec.ts`. Bộ test yêu cầu ứng dụng và fixture dùng chung `mienviet_test` hoặc `mienviet_ci`, không chạy trên dev/demo. CI cung cấp cả `DATABASE_URL` và `TEST_DATABASE_URL`; local mặc định đọc `.env.test.local`.

### Hồ sơ Producer, liên kết và trang HTX (Phase 3)

Sau migration, vào `/ho-so-san-xuat` để tự bật Producer, lưu nơi sản xuất và cho phép một HTX nhập hộ. Quản lý HTX chọn vai trò tương ứng tại `/khong-gian`. Nếu HTX cũ thiếu mã tỉnh/thành, bổ sung mã trong hồ sơ bán hàng và duyệt lại trước khi kích hoạt liên kết; không suy từ địa chỉ dạng chữ. Trang `/gian-hang/<id>` và `/htx/<id>` chỉ đọc hồ sơ đã duyệt, dùng ảnh mẫu được duyệt; không công khai tệp hồ sơ riêng. Gian hàng trước migration không có mốc kích hoạt thì không hiện nhãn mới.

Chạy `npm run test:e2e -- tests/e2e/phase-3.spec.ts` sau khi migrate, seed và build trên DB test. Playwright tạo fixture giả lập và lưu ảnh theo dự án desktop/mobile trong `test-results/`.

### Bản nháp danh mục và tìm kiếm (Phase 4–6, đang triển khai)

Migrate DB trước khi mở `/san-pham-nhap` với vai trò Seller hoặc quản lý HTX. Dữ liệu nháp chỉ xem được trong phạm vi gian hàng hoặc của Producer liên quan. Luồng hỗ trợ lưu nháp, thêm nhiều SKU và dùng ảnh mẫu. Sau khi công bố, biến thể không được sửa qua luồng nháp. Moderator công bố bản đã xác nhận tại `/duyet-san-pham`; chưa có upload Cloudinary. Producer và quản lý HTX xác nhận từng sản phẩm tại `/lien-ket-san-pham`. HTX đứng bán sản phẩm của thành viên cần liên kết sản phẩm và tư cách thành viên còn hiệu lực. Khi rút, hai bên phải thống nhất phương án cho hàng tồn và đơn đang xử lý; trang liên kết giữ lịch sử. Khi cùng Producer có bản ở gian hàng riêng và HTX với thành phần và quy trình trùng sau chuẩn hóa, `/duyet-san-pham` đưa cặp vào phân xử, không tự kết luận theo tên hay bao bì. Nếu xác nhận trùng, Seller phải dừng nhận đơn mới ở bản riêng trước khi kích hoạt liên kết HTX; chỉ mở bán lại sau khi hết xung đột. Gợi ý hiện dựa trên nội dung đã chuẩn hóa, chưa đối chiếu ngữ nghĩa hay bảng giống nguyên liệu. Tại `/kho-hang`, Seller hoặc nhân viên kho nhập, điều chỉnh và cách ly lô theo SKU đã công bố. Seller cấu hình tuyến mô phỏng tại `/vung-giao`. Khi chọn tuyến ở kho, FEFO dùng ETA của tuyến và hạn dùng tối thiểu của SKU, báo phí và lý do nếu không hỗ trợ; không giữ tồn. Màn hình có cảnh báo tồn thấp và lô cận hạn. Trang `/truy-xuat/<id>` hiển thị thông tin công khai của lô và cảnh báo cách ly, không hiển thị số tồn. Mở mã QR từ trang truy xuất; khi in mã để quét bằng điện thoại khác, đặt `MV_PUBLIC_ORIGIN` thành URL truy cập được (không dùng localhost của máy phát triển). Trang `/tim-kiem` và API `/api/tim-kiem` chỉ đọc dữ liệu đã công bố, với ba nhóm `product`, `shop`, `cooperative`. Bộ lọc sản phẩm gồm danh mục, mùa vụ, tỉnh/thành, giá tối đa, tồn đủ điều kiện tại kho và hạng sao OCOP; tồn theo địa chỉ nhận phải kiểm tra theo tuyến riêng. `/bo-suu-tap` lấy sản phẩm từ cùng nguồn công khai; `/san-pham/<id>` có sao chép liên kết và QR sản phẩm. Moderator ghi xác minh hoặc thu hồi chứng nhận giả lập tại `/xac-minh-ocop`. PostgreSQL cần cho phép migration tạo `unaccent` và `pg_trgm`. Kiểm thử: `npm run test:e2e -- tests/e2e/phase-4.spec.ts` sau khi migrate, seed và build trên DB test.

Kiểm tra thêm T18/T32 trên desktop và mobile: `npm run test:e2e -- tests/e2e/phase-4.spec.ts tests/e2e/product-cooperation.spec.ts tests/e2e/catalog-search.spec.ts`. `/gian-hang/<id>` và `/htx/<id>` hiển thị SKU công bố và OCOP còn hiệu lực; với từ khóa không có kết quả, `/tim-kiem` có thể gợi ý sản phẩm gần đúng và danh mục từ bản đã công bố. Xem [phạm vi và cách kiểm thử T34/T36](docs/ban-giao-t34-t36.md).

### Kiểm tra tích hợp T07–T17

Dùng Chrome và PostgreSQL test cục bộ trong `.env.test.local`. Sau migration và seed, chạy `npm run build`. Mở máy chủ với `node --env-file=.env.test.local node_modules/next/dist/bin/next start -H 127.0.0.1 -p 35818`, không đặt biến Google ở lần thử này. Chạy `node scripts/check-account-seller.mjs` ở cửa sổ thứ hai. Kịch bản tạo người dùng và hồ sơ giả trong DB test, cấp phiên kiểm thử cho kiểm duyệt viên và người nhận lời mời, lưu ảnh vào test-results/phase-2-3. [Ảnh lần kiểm tra](docs/kiem-thu-tai-khoan/).

### Nhắc gia hạn OCOP giả lập

Chạy `npm run ocop:notify` mỗi ngày bằng lịch bên ngoài ứng dụng hoặc gọi thủ công khi demo. Dùng cùng DATABASE_URL với ứng dụng. Thư được lưu riêng tại `.mv-private/mail` theo chứng nhận và mốc 90, 30, 7 ngày. Chạy lại cùng mốc giữ một thư. Màn hình `/ho-so-ocop` hiển thị nhắc hạn kể cả khi chưa chạy lệnh. Không gửi email thật.

Nguyên mẫu Phase 1 vẫn có thể mở tại `/nguyen-mau`; giỏ của nguyên mẫu là dữ liệu mô phỏng riêng. Trang chủ `/` dẫn tới danh mục công bố và giỏ đặt hàng tại `/dat-hang`.
