# T64 · Luồng mua hàng của HTX

Ngày 28/12/2026, A kiểm tra [#65](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/65) tại `ec81f30` trên nền [dev f3f53c0](https://github.com/tranducanhyn99-prog/ocop-marketplace/commit/f3f53c0). Các Issue #37, #44, #59 và #61 đã đóng. Dùng Node 24.21, PostgreSQL 17 và Chrome trên Windows. Playwright mô phỏng Desktop Chrome và Pixel 7.

## Kết quả cần thấy

Mỗi lượt có một HTX mới tại Huế, hai thành viên và một giỏ 550.000 đ. Dâu tách thành đơn 230.000 đ. Cà phê 120.000 đ và mật ong 200.000 đ tạo đơn thứ hai 320.000 đ.

| Cách trả | Đối chiếu lúc đặt | Desktop | Mobile |
| --- | --- | --- | --- |
| COD | Hai đơn chưa thu, không tạo giao dịch trực tuyến. Đối chiếu từng khoản khi giao. | [Đơn COD](desktop-cod.png) | [Đơn COD](mobile-cod.png) |
| VietQR chung | Một giao dịch giả lập 550.000 đ dùng chung mã cho hai đơn. | [Trả chung](desktop-common.png) | [Trả chung](mobile-common.png) |
| Kết hợp | COD 230.000 đ và một giao dịch VietQR giả lập 320.000 đ. | [Trả riêng](desktop-mixed.png) | [Trả riêng](mobile-mixed.png) |

Sau giao hàng, khách xác nhận đã nhận đủ và đánh giá cà phê. Mỗi lô nhập 6, xuất 1, còn 5. Báo cáo thành viên phải khớp SKU, người sản xuất và lô thực xuất. Thành viên thứ nhất cung cấp dâu, thành viên thứ hai cung cấp cà phê và mật ong.

| Minh chứng sau giao của lượt trả chung | Desktop | Mobile |
| --- | --- | --- |
| Xác nhận nhận hàng và đánh giá | [Đơn](desktop-delivered.png) | [Đơn](mobile-delivered.png) |
| GMV 550.000 đ, phí 3% là 16.500 đ, chờ đối soát 533.500 đ | [Tổng quan](desktop-dashboard.png) | [Tổng quan](mobile-dashboard.png) |
| Hai đơn lần lượt trừ 6.900 đ và 9.600 đ, còn 223.100 đ và 310.400 đ | [Tài chính](desktop-finance.png) | [Tài chính](mobile-finance.png) |
| Mỗi sản phẩm giao 1, hoàn 0 và phân bổ theo lô | [Thành viên](desktop-members.png) | [Thành viên](mobile-members.png) |
| Mở trang công khai sau khi giải mã QR | [Dâu](desktop-qr-0.png), [Cà phê](desktop-qr-1.png), [Mật ong](desktop-qr-2.png) | [Dâu](mobile-qr-0.png), [Cà phê](mobile-qr-1.png), [Mật ong](mobile-qr-2.png) |

## Cách B chạy lại

Mở PowerShell tại gốc nhánh T64, dùng cổng trống trên máy thử. DB dưới đây dùng riêng cho kiểm thử, chỉ nghe trên loopback và bị xóa khi dừng container. Đợi PostgreSQL sẵn sàng trước khi migrate.

```powershell
docker run --rm -d --name mv-a-64-recheck -p 127.0.0.1:55465:5432 -e POSTGRES_DB=mienviet_ci -e POSTGRES_HOST_AUTH_METHOD=trust postgres:17
$env:DATABASE_URL = 'postgresql://postgres@127.0.0.1:55465/mienviet_ci'
$env:TEST_DATABASE_URL = $env:DATABASE_URL
$env:PLAYWRIGHT_PORT = '3264'
npm ci
npx playwright install chromium
npm run db:migrate
npm run db:seed
npm run lint
npm run build
npm run test:e2e -- t64-trial.spec --workers=1 --output=test-results/verified
docker stop mv-a-64-recheck
```

Để dùng Chrome đã cài như máy A, đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` trỏ tới chrome.exe thay cho bước cài Chromium. Chọn riêng một lượt bằng `--project=mobile -g mixed`. Có thể thay bằng `desktop`, `cod` hoặc `common` tương ứng. Không cần reset T63 hoặc ghép #121 trước khi chạy.

## Phạm vi kiểm chứng

- [Bộ kiểm thử](../../../e2e/t64-trial.spec.ts) dùng [dữ liệu thử](../../../e2e/p0-flow.ts) để tạo tài khoản, phiên, địa chỉ, tuyến và danh mục sản phẩm. Đăng ký, duyệt HTX, liên kết thành viên, xác minh OCOP, nhập lô, tìm kiếm, đặt hàng, giao, đánh giá và xem báo cáo đều qua trình duyệt.
- Đăng xuất trước khi giải mã QR của ba lô. So sánh URL đầy đủ, mở liên kết và đối chiếu mã lô. Không dùng thiết bị quét vật lý.
- Bước chốt kỳ gọi trực tiếp tác vụ đối soát trong giao dịch PostgreSQL. Kiểm tra chi mô phỏng 533.500 đ, hai bút toán đúng mã đơn, chạy lại cùng kỳ không chi trùng, rồi hoàn tác để tránh ảnh hưởng kỳ của ca khác. Ảnh tài chính thể hiện trạng thái trước chốt.
- Migration, seed, lint, TypeScript và build đạt. Vitest trên DB khác có 141 ca đạt và 4 ca bỏ qua, gồm 3 ca cần bật reset demo riêng và 1 ca tạo symlink đã loại do quyền Windows. Chưa chạy CI GitHub cho nhánh này.
- Playwright đạt 6/6 với hai worker và 6/6 khi chạy lại tuần tự trên DB mới sau build. Ảnh lấy từ lượt tuần tự. Truy vấn đối chứng cuối lượt ghi nhận 12 đơn hoàn tất, tổng thu 3.300.000 đ, 4 giao dịch trực tuyến giả lập tổng 1.740.000 đ, 18 dòng thực xuất và không còn kỳ đối soát sau hoàn tác.
