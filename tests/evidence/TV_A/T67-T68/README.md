# T67 và T68 · Kết quả thử ngày 28/12/2026

Nhánh A `feature/t67-t68-demo-a` tích hợp dev `3647d47`, nhật ký `65d2638` và phần đóng gói của B tại `f2dfde8` (#120). [Cách chạy T67](../../../../docs/t67-demo.md) · [Phân vai T68](../../../../docs/t68-tong-duyet.md). [CI 6c9576e](https://github.com/tranducanhyn99-prog/ocop-marketplace/actions/runs/52337845017) đạt. [Kết quả mới nhất trên PR #124](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/124/checks). Chưa có xác nhận của người thứ hai.

### Kiểm tra bổ sung theo bàn giao T34 và T36

Ngày 28/12, chạy `npx playwright test --config=playwright.demo.config.ts home.spec --workers=1` trên PostgreSQL riêng, dữ liệu T63. Đạt 2/2 trên Chrome desktop và Pixel 7 mô phỏng. Đối chiếu năm sản phẩm bán chạy với các dòng đơn hoàn tất, điều hướng bốn liên kết thật, tạo và duyệt bài qua giao diện Admin. Khách chỉ xem được bài trên trang chủ sau công bố, liên kết biến mất sau khi ẩn. Kịch bản này reset dữ liệu, chỉ chạy trên bản thử riêng.

## T67

- Windows, Docker Desktop Linux 12 CPU logic và khoảng 7,4 GiB RAM, Ryzen 5 7535HS, Node 24.21, PostgreSQL 17, Chrome. Worktree mới và volume mới, app 35671, DB 55671 trên loopback. Máy đã có công cụ và cache. Chưa thử máy sạch thứ hai.
- Build Compose, migrate, reset lặp và kiểm tra DB riêng đạt. Dừng PostgreSQL và bật lại, readiness lần lượt 200, 503, 200. PowerShell 7.7 phục hồi sang project mới, khớp 200 mã đơn, tổng thu và nội dung tệp riêng theo SHA-256. Đã xóa project kiểm tra tạm. Chưa thử chuyển hẳn sang máy VPS.
- Sửa QR chỉ đến địa chỉ trong container, từ 0.0.0.0:3000 sang 127.0.0.1:35671. Playwright giải mã SVG, so URL và mở lại lô A và B. Lỗi chụp ảnh toàn trang lịch sử đơn trên Chrome xuất hiện ở cả hai kích cỡ. Đã chuyển sang chụp thẻ đơn được hủy và giữ xác nhận riêng cho đơn còn lại.

### Hiệu năng

Cùng project, cùng máy và DB, khởi động lại app và reset từng lượt, một trình duyệt, một lượt làm nóng và 30 lần đo từng trang. Dùng `node --import tsx scripts/benchmark-p0.mjs`. Dùng mã ứng dụng trước tối ưu ở `2690b84`, sau tối ưu ở `5d3d89b`. Thứ tự trước 1, sau 1, trước 2, sau 2. Mỗi ô là p50 / p95 tính bằng ms từ điều hướng đến khi trang tải và hiện nội dung mục tiêu.

| Thao tác | Trước 1 | Sau 1 | Trước 2 | Sau 2 |
| --- | --- | --- | --- | --- |
| Tìm com | 83,7 / 105,2 | 73,9 / 88,7 | 77,1 / 96,3 | 75,4 / 89,4 |
| Giỏ rỗng | 54,0 / 63,0 | 43,6 / 53,0 | 40,7 / 46,9 | 40,2 / 52,3 |
| Giỏ ba SKU | 62,0 / 77,9 | 62,1 / 77,2 | 62,0 / 77,3 | 62,3 / 76,9 |
| Báo cáo doanh thu | 47,2 / 63,4 | 44,7 / 51,2 | 45,3 / 52,1 | 44,7 / 51,4 |

Ba GET /tim-kiem?q=com liên tiếp, mỗi lượt 8 sản phẩm. Chờ 12 giây trước khi đọc lại seq_scan của purchase_rating trong pg_stat_user_tables. Trước thay đổi tăng từ 267 lên 291, sau gom nhóm tại `0a349f1` tăng từ 328 lên 331. Giữ quy tắc loại đánh giá ẩn. Lượt thăm dò riêng trước khi ghép tối ưu giỏ và báo cáo cho p50 tìm kiếm 77,8 → 88,8 ms và p95 134,2 → 110,6 ms. Không dùng lượt này trong bảng xen kẽ.

Giỏ đọc lô và lượng giữ chung theo danh sách SKU thay cho từng SKU. Chưa thấy giảm đáng kể thời gian hiển thị giỏ. Báo cáo lọc đơn theo shop và khoảng ngày giao ngay trong SQL trước khi tính tài chính. p95 doanh thu giảm ở cả hai cặp, mức chênh cặp hai nhỏ. Đây là đo cục bộ trên dữ liệu mẫu, chưa đo nhiều người đồng thời.

## 14 báo cáo

Chạy script chuẩn bị báo cáo sau reset. Kỳ tháng 1 tính từ 01 đến hết 31/01/2026. Ngày chạy tính theo giờ Việt Nam vì ngày nhập lô, thu hồi và vi phạm được tạo lúc diễn tập. Số dòng chỉ tính trang đầu tại lần đo, không bao gồm tiêu đề. Kiểm tra vai trò, tên báo cáo, bảng có dữ liệu, liên kết, HTTP 200 và chữ ký tệp cho 56 lượt tải. Chưa so từng ô Excel và PDF với màn hình.

| Vai trò | Báo cáo | Kỳ | Dòng | Ảnh |
| --- | --- | --- | ---: | --- |
| Admin | Tổng quan | 01/2026 | 36 | [Máy tính](desktop-overview.png) · [Điện thoại](mobile-overview.png) |
| Admin | Đơn hàng | 01/2026 | 7 | [Máy tính](desktop-orders.png) · [Điện thoại](mobile-orders.png) |
| Admin | OCOP | 01/2026 | 16 | [Máy tính](desktop-ocop.png) · [Điện thoại](mobile-ocop.png) |
| Admin | Địa phương | 01/2026 | 10 | [Máy tính](desktop-regions.png) · [Điện thoại](mobile-regions.png) |
| Admin | Truy xuất và thu hồi | Ngày chạy | 92 | [Máy tính](desktop-trace.png) · [Điện thoại](mobile-trace.png) |
| Admin | Vận chuyển | 01/2026 | 1 | [Máy tính](desktop-shipping.png) · [Điện thoại](mobile-shipping.png) |
| Admin | Vi phạm | Ngày chạy | 1 | [Máy tính](desktop-violations.png) · [Điện thoại](mobile-violations.png) |
| Admin | Nhật ký | Ngày chạy | 1 | [Máy tính](desktop-audit.png) · [Điện thoại](mobile-audit.png) |
| FinanceStaff | Doanh thu | 01/2026 | 16 | [Máy tính](desktop-revenue.png) · [Điện thoại](mobile-revenue.png) |
| FinanceStaff | Đối soát | 01/2026 | 17 | [Máy tính](desktop-settlement.png) · [Điện thoại](mobile-settlement.png) |
| FinanceStaff | Hiệu quả HTX | 01/2026 | 1 | [Máy tính](desktop-cooperative.png) · [Điện thoại](mobile-cooperative.png) |
| FinanceStaff | Thành viên | 01/2026 | 6 | [Máy tính](desktop-members.png) · [Điện thoại](mobile-members.png) |
| WarehouseStaff | Tồn kho | 01/2026 | 7 | [Máy tính](desktop-inventory.png) · [Điện thoại](mobile-inventory.png) |
| SupportStaff | Hậu mãi | Ngày chạy | 2 | [Máy tính](desktop-aftersales.png) · [Điện thoại](mobile-aftersales.png) |

| Mua hàng | Máy tính | Điện thoại mô phỏng |
| --- | --- | --- |
| Hai đơn | [Tách đơn](desktop-demo-split.png) | [Tách đơn](mobile-demo-split.png) |
| Thu tiền | [Thanh toán](desktop-demo-payment.png) | [Thanh toán](mobile-demo-payment.png) |
| Hoàn một phần | [Hủy dâu](desktop-demo-cancellation.png) | [Hủy dâu](mobile-demo-cancellation.png) |

## Đối chiếu Issue #1

| Nhóm tiêu chí | Bằng chứng và phần cần xác nhận |
| --- | --- |
| Luồng chính | [T64](../T64/README.md) đạt 6/6. Kiểm tra lại thao tác đăng ký và duyệt từ đầu khi đổi vai. |
| Tranh tồn | [T66-01](../T66/README.md) kiểm tra hai phiên và lượng còn lại. |
| OCOP | T66-03 và demo recall-expiry kiểm tra các mốc và đơn đang giao. Tổng duyệt cần kiểm tra thêm ngừng nhắc sau phản hồi. |
| Ngoài vùng | T66-02 và demo exceptions kiểm tra tuyến 36 giờ, tổng còn 320.000 đ. |
| Hủy trước bàn giao | T66-04 và demo scenario kiểm tra hoàn một lần. |
| Thu hồi | T66-05 và demo recall-expiry đối chiếu cả hai lô, đơn liên quan và QR. |
| Phân quyền | Demo roles, shop-scope và Vitest kiểm tra phạm vi. Khi đổi người, thử lại URL và tệp ngoài quyền, liên kết HTX khác tỉnh, đăng bán trùng. |
| Thời hạn, giao dịch lặp | T65 đạt 4/4, T64, T66 và Vitest tài chính kiểm tra lặp, hoa hồng 12.000 trên 400.000 đ thực bán. |
| Dữ liệu demo | Kiểm tra reset hai lần với 10 HTX, 5 cơ sở độc lập, 10 địa phương, 90 sản phẩm, 200 đơn, 91 lô và 10 triệu đồng giả lập. Tài khoản cho 12 vai trò kể cả khách. Chờ xác nhận máy thứ hai. |

## Hồi quy

- Mã ứng dụng `5d3d89b`, sửa URL `e1c148b`, bộ báo cáo `85a7d42`. Lint, TypeScript và build đạt. Compose demo 42/42 với 1 worker sau khi sửa QR. Playwright T64 và T66 trên DB test tách biệt đạt 16/16 khi chạy riêng sau một lỗi chụp ảnh toàn trang T64 desktop trong lượt đầu. T65 đạt 4/4 với bản build dành cho giả lập OAuth.
- Vitest chung 145 đạt, 5 bỏ qua. Bốn ca cần bật cờ Compose/reset đã chạy riêng trong nhóm 8/8. Ca tạo symlink loại khỏi lượt Windows vì giới hạn quyền. Kiểm tra cấu hình cổng và URL QR chạy lại đạt sau thay đổi.
- Ảnh từ lượt 42/42 đầu tiên sau khi bổ sung dữ liệu báo cáo. Lượt 42/42 sau cùng bổ sung giải mã QR và đã reset demo sau kiểm tra. Không dùng tiền hoặc tài khoản thật.
