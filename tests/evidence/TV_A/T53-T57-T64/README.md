# Kiểm tra cục bộ của A ngày 2026-12-23

Nhánh `feature/t53-t57-t64-a` từ `origin/dev` tại `aaebec3`. Dùng PostgreSQL 17 riêng, tài khoản mẫu và tiền mô phỏng. Chưa nghiệm thu Phase 10.

## Chạy lại

Dùng hai biến DATABASE_URL và TEST_DATABASE_URL cùng trỏ đến cơ sở dữ liệu thử riêng tên mienviet_ci. Trên Windows có thể đặt PLAYWRIGHT_CHROMIUM_EXECUTABLE trỏ tới Chrome đã cài.

```sh
npm run db:migrate
npm run db:seed
npm test -- tests/ratings.test.ts tests/dispatch.test.ts tests/dashboard.test.ts tests/operational-reports.test.ts tests/operations.test.ts
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=2 tests/e2e/t64-trial.spec.ts
npm run test:e2e -- --workers=2
```

## Kết quả theo ticket

- **T53** · db07889 và f8aa866. Một đơn đã xác nhận và một đơn hủy vì người bán quá hạn xác nhận cho tỷ lệ 50% (1/2). Chạy lại xử lý quá hạn không tăng tử số. Đơn chờ trả trực tuyến, hết hạn thanh toán và đơn khách hủy trước xác nhận đều không tính. Gian hàng khác chỉ có đơn khách rút hiển thị chưa đủ dữ liệu. Trang HTX và trang gian hàng dùng cùng lịch sử của gian hàng, không lọc kỳ. Các tệp xuất báo cáo không có chỉ số uy tín này. Hai chỉ số chuyển đổi #103 giữ nguyên.
- **T57** · 47a0eec. Khi chưa lọc, CSKH vẫn thấy cả hai hồ sơ. Hai nhân viên đơn hàng thuộc hai gian hàng có phân công khác nhau. Lọc theo mã người chỉ giữ hồ sơ đang chờ đúng gian hàng. Chuyển CSKH sẽ bỏ phân công phía bán. Người mua không lấy được thông báo hay danh sách nhân viên bằng cách điền mã vào URL. Kho và đơn hàng dùng chủ gian hàng và nhân viên có vai trò đang hoạt động theo phạm vi. Bộ lọc thể hiện trách nhiệm theo gian hàng, không có thao tác tự nhận việc. Hàng đợi không có phân công cá nhân vẫn lọc riêng được.
- **T64** · 255f89f. Sáu lượt thử riêng đạt trên desktop và mobile. Dùng phiên thử, HTX đã duyệt, địa chỉ Huế và ba lô có sẵn. Thêm ba sản phẩm qua trang chi tiết, kiểm tra hai đơn 230.000 và 320.000 đồng. Chạy COD riêng, VietQR chung 550.000 đồng, COD 230.000 kết hợp VietQR 320.000. Với COD, người bán xác nhận, tạo vận đơn, bàn giao, kiểm tra mục lô thực xuất, giao đủ và đối chiếu từng khoản. Khách thấy hai khoản đã thu và gửi đánh giá cà phê.

## Giới hạn

Các bài kiểm thử riêng về HTX, OCOP, kho, QR và tài chính dùng dữ liệu khác nhau. T64 chưa đi liên tục từ đăng ký HTX, liên kết thành viên, duyệt OCOP, nhập lô, tìm kiếm đến quét QR và đối chiếu sản lượng từng người sản xuất, hoa hồng, khoản chi, dashboard trên cùng đơn. Chờ bộ dữ liệu T63 của B và các phụ thuộc #37, #44, #59, #61 của #65. T66 vẫn chờ #49 và #55.

## Hồi quy và ảnh

Migration và seed đã chạy trên cơ sở dữ liệu thử mới. ESLint, TypeScript và Next.js build đạt. Vitest đạt 116/116 trong 36 tệp. Playwright đạt 44/44 với hai worker, gồm 6 lượt T64.

| Bước | Desktop | Mobile |
| --- | --- | --- |
| Uy tín HTX | [Ảnh](cooperative-public-desktop.png) | [Ảnh](cooperative-public-mobile.png) |
| Lọc cá nhân | [Ảnh](loc-ca-nhan-desktop.png) | [Ảnh](loc-ca-nhan-mobile.png) |
| COD sau giao và đánh giá | [Ảnh](cod-delivered-desktop.png) | [Ảnh](cod-delivered-mobile.png) |
| VietQR chung | [Ảnh](common-desktop.png) | [Ảnh](common-mobile.png) |
| COD và VietQR | [Ảnh](mixed-desktop.png) | [Ảnh](mixed-mobile.png) |
