# Phase 7 · Minh chứng của B

Kiểm thử cục bộ với PostgreSQL test: **44 Vitest, 18 Playwright desktop/mobile**, migrate, seed, lint, build đều đạt. [Log kiểm thử](kiem-thu.log) · [Log Playwright](playwright.log).

| Ca | Minh chứng |
| --- | --- |
| Hai đơn cùng shop, tách hàng tươi và hàng thường | [Desktop](tach-don-desktop.png) · [Mobile](tach-don-mobile.png) |
| Trả chung 550.000đ, ghi thu đúng 230.000đ và 320.000đ; không nhận sai số tiền | [Desktop](doi-chieu-thu-desktop.png) · [Mobile](doi-chieu-thu-mobile.png) |
| Luồng trình duyệt và hai yêu cầu song song (còn 5, mỗi bên đặt 4; đúng một HTTP 200, bên còn lại HTTP 409/tồn 1) | [Video desktop](checkout-desktop.webm) · [Video mobile](checkout-mobile.webm) |

## Chạy lại

Sau khi áp dụng migration `0014_phase_7_checkout`, chạy `npm test -- tests/checkout.test.ts` và `npm run test:e2e -- tests/e2e/phase-7.spec.ts` trên DB test. Từ chi tiết SKU đã công bố, chọn Thêm vào giỏ hoặc Mua ngay, chọn một địa chỉ đã lưu kèm tỉnh giao ở `/dat-hang`. Xem kết quả tại `/don-hang`; cửa hàng xem COD tại `/don-ban`; tài chính có quyền gian hàng tra soát tại `/tra-soat`. Chạy `npm run checkout:expire` trên đúng DB để quét hết hạn trực tuyến; `MV_CHECKOUT_HOLD_MINUTES` mặc định 15.

## Bàn giao A / tiêu chí chưa xác minh

- **T37/T39:** giỏ SKU công bố dùng bộ nhớ trình duyệt riêng với giỏ mẫu. Địa chỉ lưu tỉnh/thành riêng; checkout không nhận tỉnh khác. A đối chiếu quy tắc đóng gói khi tích hợp. Kiểm tra dòng không giao được vẫn ở giỏ và cả giỏ bị khóa nếu không có nhóm hợp lệ.
- **T41/T43:** kiểm tra quyền xác nhận COD theo gian hàng, phương thức hỗn hợp, và không suy ra COD đã thu từ trạng thái đã phân bổ. Ghi nhận thực thu COD thuộc giao nhận; chưa có trong Bridge Phase 7.
- **T38/T40:** kiểm tra tồn vật lý/tồn đang giữ/tồn đã phân bổ ở kho, việc từ chối giảm tồn vật lý dưới phần đã giữ, giá/điều kiện đổi sau preview, tài khoản khác không xem được đơn. T28 và PR nền vẫn phải được nghiệm thu theo quy trình.
- **T42:** QR chỉ chứa tham chiếu dữ liệu mô phỏng, không chuyển tiền. VNPAY có mô phỏng mặc định và adapter Sandbox tùy chọn với kiểm thử cục bộ; chưa nghiệm thu kết nối nhà cung cấp. Chỉ cấp cấu hình thử nghiệm khi nghiệm thu VNPAY end-to-end.
- **T44:** kiểm tra trước/đúng/sau hạn, thu trước hạn nhưng thông báo tới sau khi kho đã giải phóng, và replay. Có ghi khoản tra soát; xử lý hoàn thực hiện ở T54, không tự hoàn tại đây. Tác vụ hết hạn cần cấu hình lịch bên ngoài khi vận hành tự động.

## Phase 8 · Hậu mãi và hoàn tiền

**50 Vitest, 18 Playwright desktop/mobile**, migration, seed, lint và build đạt cục bộ. [Log kiểm thử](phase-8-kiem-thu.log) · [Log Playwright](phase-8-playwright.log).

- Hủy riêng đơn 230.000đ, giữ nguyên thu 320.000đ của đơn còn lại: [desktop](phase-8-huy-va-cho-hoan-desktop.png) · [mobile](phase-8-huy-va-cho-hoan-mobile.png).
- Bàn giao, giao đủ và hồ sơ bằng chứng riêng: [desktop](phase-8-ho-so-hau-mai-desktop.png) · [mobile](phase-8-ho-so-hau-mai-mobile.png) · [video desktop](phase-8-hau-mai-desktop.webm) · [video mobile](phase-8-hau-mai-mobile.webm). Kiểm tra người chưa đăng nhập không tải được tệp.
- Chạy riêng `npm test -- tests/after-sales.test.ts`: đổi địa chỉ, hủy và bàn giao đồng thời, thay lô an toàn sau hết hạn OCOP và hủy khi không còn giao đúng cam kết, thu hồi một lô trước/sau giao, giới hạn hoàn và chạy lặp.
- Áp dụng migration `0015_phase_8_after_sales`. Mở `/don-hang` (người mua), `/don-ban` (gian hàng), `/kho-hang` (thu hồi), `/hau-mai` (gian hàng/CSKH/quản trị), `/tra-soat` (tài chính). `npm run orders:ocop` chạy quét OCOP thủ công trên DB mô phỏng. Có thể cấu hình cửa sổ đổi trả bằng `MV_RETURN_FRESH_HOURS`, `MV_RETURN_FRAGILE_HOURS`, `MV_RETURN_REGULAR_HOURS`.

### Bàn giao A và Phase 9

- **T46/T47:** thử hai địa chỉ đã lưu ở hai tỉnh và kiểm tra lại phí trước khi đổi. Tạo mã vận đơn không chặn tự hủy; chỉ thao tác bàn giao khóa quyền hủy. Kiểm thử chuyển trạng thái giữa hai vai trò trên PR.
- **T48:** theo dõi mốc OCOP 12/24/48 giờ bằng lệnh riêng; thông báo trong ứng dụng. Cần đối chiếu lịch chạy tự động, lịch sử liên hệ và cách quản trị xử lý hồ sơ thu hồi do vi phạm. Không gửi email/SMS.
- **T50:** đối chiếu số lô thực xuất và QR công khai (chỉ có cảnh báo cách ly, không có danh sách khách). Ca trước bàn giao thay lô tự động khi còn lô an toàn; nếu thiếu và chưa thu tiền, cần hủy hoặc thay lô theo quy trình, không tạo khoản hoàn khống. Người mua xem thông báo trong chi tiết đơn.
- **T52:** bằng chứng PNG/JPEG lưu ngoài `public`; demo lưu tệp một instance. Cần A kiểm tra đầy đủ quyền CSKH/quản trị và việc tạm dừng tự hoàn thành/đối soát khi nối T51/T58. Vận chuyển nối tối thiểu để chạy luồng; chưa làm trọn giao thiếu, giao lại và hoàn kiện của T49.
- **T54 → T58:** hoàn tiền chỉ là mô phỏng, tách tiền hàng/phí; COD dùng tham chiếu nhận hoàn giả lập và xác minh, không dùng tài khoản thật. Gắn khoản hoàn về kỳ đã chi khi có mô hình kỳ T58; chưa có chi trả thật.

## Phase 9 · Tài chính, HTX và báo cáo

**52 Vitest, 20 Playwright desktop/mobile**, migration, seed, lint và build đạt cục bộ. [Log kiểm thử](phase-9-kiem-thu.log) · [Log Playwright](phase-9-playwright.log).

- [Hoa hồng desktop](phase-9-hoa-hong-desktop.png) · [mobile](phase-9-hoa-hong-mobile.png). Đơn 500.000đ + phí 30.000đ, hoàn tiền hàng 100.000đ → hoa hồng 12.000đ, phần người bán 388.000đ. Đã chi 485.000đ trước đó → kỳ mới điều chỉnh −97.000đ, giữ kỳ cũ và không lập lệnh chi âm.
- [Xuất báo cáo desktop](phase-9-xuat-bao-cao-desktop.png) · [mobile](phase-9-xuat-bao-cao-mobile.png) · [Excel mẫu](doanh-thu-mau.xlsx) · [PDF mẫu](doanh-thu-mau.pdf) · [video desktop](phase-9-bao-cao-desktop.webm) · [mobile](phase-9-bao-cao-mobile.webm). Kiểm tra tài chính, kho, CSKH và quản lý HTX không tải được dữ liệu ngoài quyền. Quản lý HTX không có quyền tài chính chỉ thấy sản lượng.
- `npm test -- tests/finance.test.ts` trên PostgreSQL test: chạy kỳ lặp, giữ khoản đang tranh chấp, chia số lượng và tiền hoàn của dòng 6/4 theo lô xác định hoặc theo tỷ lệ (ghi nhãn phân bổ kế toán), không sửa truy xuất.
- Mở `/tai-chinh` và `/bao-cao` sau migration `0016`–`0017`. `npm run orders:complete` tự hoàn thành đơn giao đủ quá 72 giờ nếu không có tranh chấp; `npm run finance:settle` chốt kỳ thứ Hai gần nhất theo giờ Việt Nam. Dùng database mô phỏng. Không chuyển tiền thật.

**A cần đối chiếu:** lịch chạy ngoài web, nhắc nhận 24 giờ của T51, cảnh số liệu dashboard T59 dùng chung công thức B, và đủ 8 báo cáo của A để đạt 14 báo cáo P0. Báo cáo kho là ảnh chụp hiện tại, không tái tạo tồn lịch sử. Trường người sản xuất mới được lưu theo lô; lô cũ thiếu dữ liệu dùng người sản xuất trên sản phẩm làm mặc định. Chỉ thống kê đóng góp, không chia tiền thành viên.

## Rà soát cuối trước khi gửi A

[Phiếu nghiệm thu và cách tạo bộ dữ liệu riêng](../../../../docs/nghiem-thu-phase-7-9.md). Chạy lại từ **PostgreSQL mới**: áp dụng đầy đủ migration đến `0018`, seed, lint, build, **53 Vitest và 20 Playwright** đạt. [Log DB mới](ra-soat-db-moi.log) · [Log Playwright](ra-soat-playwright.log). Đã thử seed demo chạy thành công trên DB demo và bị từ chối trên DB test.

### Chạy lại sau yêu cầu review A

[Log trên PostgreSQL mới](ra-soat-review-a.log): migration đến `0019`, seed, lint, build, 69 Vitest và 20 Playwright desktop/mobile đều đạt. Bao gồm OCOP bị thu hồi chặn hoàn tất và đối soát, Admin ghi lý do bỏ tạm giữ sau khi đã giao, trả hàng sau khi loại một phần trước bàn giao, xác nhận thu COD bổ sung có mốc thu không đổi khi gửi lại, và checkout kiểm tra vai trò/hết hạn qua HTTP. Đơn COD cũ không có mốc thu phải xác nhận lại trước khi đối soát; không suy thời điểm thu từ mốc giao.

Đây là bằng chứng kỹ thuật, không phải review A, kết quả CI từ GitHub hay xác nhận đóng Issue.
