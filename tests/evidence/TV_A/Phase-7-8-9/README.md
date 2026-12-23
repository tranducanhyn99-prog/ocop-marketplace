# Miền Việt · Ghép thử của A ngày 2026-12-21

Nhánh cục bộ `feature/a-phase-7-9-tich-hop` bắt đầu từ `b7179f97dd0ffa9bd48e8003afd48d7ceebe7bc5` (#101). Đã kiểm tra quan hệ tổ tiên với `dev` tại `da0ff865f9ca20fc6953e39809109d173b00fb51` và nhánh B `feature/t38-phase-7` tại `3dc5aeb5b37ce8628053a6d61e8284464514b669` (#92). Giữ nguyên các nhánh gốc. Kết quả cục bộ không thay đổi trạng thái GitHub.

## Kiểm tra GitHub

Đối chiếu lại bằng `git ls-remote` và `gh pr list`. Tất cả PR sau còn mở, đích dev. Cột nền ghi baseRefOid do GitHub trả về tại lần kiểm tra. Không PR nào có phê duyệt độc lập.

| PR | HEAD theo thứ tự | Nền | CI và review |
|---|---|---|---|
| #88 | 1a96ecf | 7d81c93 | Đạt, chỉ nhận xét |
| #89 | 77bdeac | 7d81c93 | Có cả FAILURE và SUCCESS, chỉ nhận xét |
| #90 | 22137cd | 7d81c93 | Đạt, chỉ nhận xét |
| #92 | 3dc5aeb | 7d81c93 | Đạt, chỉ nhận xét |
| #93–#95 | 906a9d5, 385437f, 011ddc3 | da0ff86 | Đạt, nháp, chưa review |
| #96–#98 | 295ed89, 5240d85, bc7bbbe | da0ff86 | Đạt, nháp, chưa review |
| #99–#101 | 744d89b, dceb5cb, b7179f9 | da0ff86 | Đạt, nháp, chưa review |

Các số dưới đây đều là **số Issue**. Đọc trái sang phải, Issue bên trái còn chờ các Issue bên phải. Các phụ thuộc vẫn mở dù có mã để chạy thử.

- Phase 7 A · #38 ← #32, #40 ← #13/#38, #42 ← #41, #44 ← #42/#43.
- Phase 7 B · #39 ← #29, #41 ← #24/#39/#40, #43 ← #41, #45 ← #43.
- Phase 8 A · #46 ← #42/#43/#18, #48 ← #46/#47, #50 ← #48, #52 ← #50, #54 ← #36/#50.
- Phase 8 B · #47 ← #43/#42, #49 ← #47/#25, #51 ← #48/#31, #53 ← #50, #55 ← #53/#47.
- Phase 9 A · #56 ← #23/#25/#16, #58 ← #45/#46/#53/#49, #60 ← #57/#50/#54, #62 ← #51/#60/#56/#58.
- Phase 9 B · #57 ← #55/#52, #59 ← #57, #61 ← #57/#48/#22, #63 ← #59/#61.
- Phase 10 A · #65 ← #37/#59/#61/#44, #67 ← #55/#49/#45/#51. Chưa tổng duyệt #69.

## Kết quả tại nhánh A

PostgreSQL 17 mới trên cổng 55497. Migrate đến 0030 và seed thành công. ESLint, TypeScript và build Next.js đạt. Bộ Vitest mặc định 29 tệp, 78/78 ca đạt trong 7,13 giây. [Playwright 24/24](playwright.txt) trong 50,9 giây, gồm 12 ca desktop và 12 ca mobile. Ở lần thử trước thay đổi ETA, lệnh orders:tick chạy hai lượt, mỗi lượt kiểm tra 21 đơn. Ca hợp đồng riêng bên dưới vẫn lỗi.

## Cập nhật thời gian giao ngày 2026-12-21

Anh chọn phương án A. Cộng một lần thời gian chuẩn bị 12 giờ cho hàng tươi, 48 giờ cho các nhóm còn lại vào thời gian tuyến khi báo giá. Khi khách chốt đơn, lưu riêng giờ chuẩn bị, giờ chạy tuyến và thời điểm giao. Không cập nhật ngược đơn cũ. Hạn xác nhận của người bán giữ nguyên 6 hoặc 24 giờ.

Kiểm tra bằng tests/eta.test.ts và tests/e2e/a-checkout.spec.ts. Hai gian hàng, ba đơn trên tuyến 4 giờ cho kết quả 16, 52 và 52 giờ. Hạn bàn giao vẫn lấy mốc sớm hơn giữa hạn tính từ xác nhận và giờ giao trừ giờ vận chuyển. Thử bàn giao sau 2 giờ, đổi địa chỉ hai lần và loại lô còn 10 giờ. Mẫu hậu mãi đổi hạn lô đầu từ 8 lên 20 giờ để vẫn dư 4 giờ sau khi giao. Ca thu hồi riêng của #92 vẫn tái hiện cùng lỗi.

## Cách chạy

Dùng PostgreSQL 17 trống, tên mienviet_test hoặc mienviet_ci. Đặt DATABASE_URL và TEST_DATABASE_URL cùng trỏ đến DB thử nghiệm riêng. Dùng Node 24, Chrome cục bộ qua PLAYWRIGHT_CHROMIUM_EXECUTABLE hoặc Chromium của Playwright. Dữ liệu và tiền đều mô phỏng. Không dùng DB demo hay tài khoản thật.

```powershell
npm run db:migrate
npm run db:seed
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=2 --reporter=line
```

Chạy riêng luồng giao diện bằng `npm run test:e2e -- a-checkout phase-7 --workers=2`. Playwright dùng desktop và cấu hình Pixel 7. Tài khoản, phiên, tuyến và tồn được tạo trong DB test, bao gồm cookie phiên hợp lệ để đổi vai. Không kiểm thử nhập mật khẩu trong a-checkout. Một gian có tên mẫu HTX A, không suy ra đã chạy đăng ký HTX.

- **T37/T39/T41/T43** · Giỏ khách 4 SKU, Mua ngay không mất giỏ. Tuyến 36 giờ loại dâu khỏi tổng. Đổi giá trà 70.000 → 71.000 đồng sau báo giá, chặn xác nhận cũ và kiểm tra DB chưa có đơn. Xác nhận lại có hai COD 230.000 và 320.000 chưa thu cùng VietQR riêng. Xem [desktop](two-stores-desktop.png), [mobile](two-stores-mobile.png), [COD desktop](cod-desktop.png), [COD mobile](cod-mobile.png). Kiểm tra trả chung trong phase-7.spec.ts và trả riêng ba phương thức trong a-payments.test.ts. VNPAY chỉ mô phỏng.
- **T45/T47/T49/T51** · Seller xác nhận, lập vận đơn, xem lô, bàn giao, ghi thiếu, giao lại và đối chiếu 320.000 đồng. Buyer xem lịch sử và mua lại. Xem [desktop](dispatch-desktop.png), [mobile](dispatch-mobile.png). Chạy `npm run orders:tick` để nhắc, hủy quá hạn và tự hoàn thành. Lịch bên ngoài chưa cài. Dùng dispatch.test.ts để thử mốc giờ, tranh chấp hủy và bàn giao, ghi 2/3, giao lặp và chặn nhập lại hàng không đạt. Tra soát giao thiếu lưu ở nhật ký vận đơn, còn cần nối quyết định tiền hàng và phí giao của #55. Kiện có giao thiếu bị chặn nhập lại toàn bộ, chờ xác minh số lượng còn lại từng lô.
- **T53** · Người mua chấm điểm dòng thực giao. Điểm lấy từ đánh giá chưa bị ẩn. Ảnh trong kho cục bộ ngoài public, chờ Moderator duyệt. Chưa thử Cloudinary. Chỉ số hủy do người bán hiện chỉ đếm quá hạn xác nhận. Cần đối chiếu thêm hợp đồng phân trách nhiệm hủy trước khi dùng để đánh giá người bán.
- **T55** · Từ /khong-gian vào /vi-pham. Admin đình chỉ, rà đơn mở. Gian hàng khác tải bằng chứng nhận 404, chủ gian nhận 200. Chủ gian giải trình, Admin gỡ biện pháp, chủ gian xem kết quả tại [desktop](appeal-desktop.png) và [mobile](appeal-mobile.png). Kiểm thử riêng với quyết định từ chối sản phẩm, quyền khóa dài hạn và cách ly lô. Xem xét hồ sơ đăng ký tiếp tục qua /ban-hang.

## Lỗi hợp đồng phải giữ lại khi bàn giao

Ca độc lập [contract-check.ts.txt](contract-check.ts.txt) được chạy như tests/a-contract-check.test.ts bằng Vitest. Chép vào đúng vị trí trong worktree thử riêng rồi chạy `npm test -- tests/a-contract-check.test.ts`. Kết quả **1 thất bại** ngoài bộ kiểm thử mặc định. Hai hộp cùng SKU, thu hồi một trước giao, hoàn 115.000 đồng. Giao hộp còn lại và yêu cầu đổi trả một hộp. openCase ở src/server/after-sales.ts tính cả hồ sơ removed vào lượng đã xử lý và báo “Số lượng vượt phần còn có thể đổi trả.” B cần đối chiếu lượng thực giao với lượng đã giải quyết sau giao. Không thay hợp đồng của B để làm ca này qua.

T57 còn thiếu lịch sử chuyển cấp và liên hệ OCOP từ B. T59 cần đối chiếu giao thiếu và khoản hoàn sau thu hồi với kỳ chi trả. T61 chờ hai nguồn trên. Khi B cập nhật, so SHA, chạy lại ca độc lập và toàn bộ bộ thử trước review.

## Đối chiếu phạm vi báo cáo

| T61 của A · kế hoạch đối chiếu ban đầu | Nguồn cần xác minh | Phần đối chiếu trong T62 của B |
|---|---|---|
| Tổng quan sàn | Tiền hàng, phí, hoàn, hoa hồng theo kỳ | revenue, settlement |
| Đơn và chuyển đổi | Lần đặt, đơn con và mẫu số lượt xem | revenue, aftersales |
| OCOP | Hiệu lực khi đặt, thu hồi, nhắc và chuyển cấp | inventory, aftersales |
| Phân bố địa phương | Tỉnh của địa chỉ lúc chốt và vùng HTX | cooperative |
| Truy xuất và thu hồi | Lô thực giao, thành viên, phần đã loại | members, inventory, aftersales |
| Vận chuyển | Vận đơn, số giao, phí, COD thực thu | settlement, aftersales |
| Vi phạm | Quyết định và giải trình theo phạm vi | Không xuất chứng cứ qua báo cáo B |
| Nhật ký quản trị | Tác nhân, thời gian, quyết định | settlement để đối chiếu kỳ chi |

Sáu loại hiện có trong src/server/reports.ts thuộc B. Cùng kiểm tra ngày Việt Nam, bộ lọc, quyền trên URL, tiếng Việt, phân trang Excel và PDF. Đối chiếu 500.000 tiền hàng, hoàn 100.000, phí giao 30.000, hoa hồng 3% là 12.000, còn 388.000. Kỳ chốt thứ Hai 00:00 giờ Việt Nam. Chưa xác nhận đủ 14 báo cáo.

## Kiểm thử cục bộ ngày 2026-12-23

Nền `origin/dev` tại `4ac856e` sau #102. Anh cho phép triển khai cục bộ T57, T59 và T61 khi các Issue chặn còn mở. Chạy migration 0032 và 0033 trên PostgreSQL 17 riêng. Hai bảng mới lưu trạng thái đọc, thời điểm đăng nhập và quét lô. Ngày đăng ký cũ chưa biết được giữ trống.

- T57 · Mở `/thong-bao` từ Không gian làm việc. Chọn vai trò kiểm duyệt, lọc và đọc một hồ sơ. Đổi sang SuperAdmin để kiểm tra cấu hình và lịch sử. [Kiểm thử](../../../operations.test.ts) kiểm tra ghi lặp, phân quyền CSKH với OCOP, giá trị sai, phụ phí trên báo giá mới và phí của đơn đã đặt.
- T59 · Mở `/tong-quan`, chọn kỳ rồi xem kỳ trước cùng số ngày theo múi giờ Việt Nam. [Kiểm thử](../../../dashboard.test.ts) có hai đơn chung khoản thu, kiểm tra giới hạn dữ liệu giữa gian hàng và quyền tài chính HTX. Lượt đăng nhập và quét dùng mốc thời gian mới. Kho và trạng thái hồ sơ dùng trạng thái hiện có. Địa phương theo hồ sơ gian hàng.
- T61 · Chọn Báo cáo cùng kỳ, đối chiếu [số liệu](../../../operational-reports.test.ts) và [quyền tải trực tiếp](../../../e2e/operations.spec.ts). Anh đã chọn cả hai tỷ lệ. Kiểm tra giao đủ trên số đơn tạo trong kỳ và số đơn mới trên lượt mở trang sản phẩm công khai. Ca một đơn, hai lượt xem và một lần gửi lặp cho 50%. Dữ liệu trước migration 0034 chưa có lượt xem. Ca vận chuyển xuất 3, thực giao 2, thiếu 1 và phát lại sự kiện cuối vẫn có một dòng. Tệp mẫu 150 dòng dữ liệu được kiểm tra bằng XML của Excel và trích văn bản PDF trên 7 trang.

Chạy `npm run db:migrate`, `npm run db:seed`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e -- --workers=2`. Dùng cùng cơ sở dữ liệu thử cho ứng dụng và Playwright. Các ca tải tệp của A bao phủ tám loại mới. Sáu báo cáo của B dùng lại kiểm thử có sẵn. Cần review chéo trước nghiệm thu.

## Chuẩn bị Phase 10

**T64** · Tạo HTX và hai thành viên cùng địa phương qua giao diện. Duyệt OCOP, nhập lô, tìm sản phẩm và giao về Huế. Tái sử dụng bộ dâu 230.000, cà phê 120.000, mật ong 200.000, phí mẫu 0. Chạy độc lập hai COD, VietQR chung 550.000, COD kết hợp VietQR. Truy QR từng lô, kiểm phần thành viên, đánh giá, hoa hồng và kỳ chi. Chờ dashboard trước khi đối chiếu toàn luồng.

**T66** · Tạo bộ dữ liệu mới cho mỗi ca. Chưa chạy đủ năm ngoại lệ bằng giao diện.

1. Hai người cùng báo giá 4 hộp khi còn 5. Sau xác nhận chỉ một người giữ được hàng, người kia thấy còn 1. Đã có kiểm thử API.
2. Địa chỉ tuyến 36 giờ, dâu giới hạn 24 giờ còn trong giỏ. Với bộ ba sản phẩm của HTX, tổng còn 320.000.
3. Chứng nhận hết hạn trước bàn giao. Chạy quét OCOP tại các mốc 12, 24, 48 giờ. Kiểm nhắc, chuyển CSKH, hủy đúng đơn.
4. Trả chung 550.000. Sau xác nhận và tạo mã nhưng trước bàn giao, hủy dâu chỉ hoàn 230.000. Đơn 320.000 tiếp tục.
5. Cách ly một lô đã giao, kiểm cảnh báo QR không lộ dữ liệu đơn. Đối chiếu lô và đơn không liên quan, kiểm lại ca thu hồi trước giao ở trên.
