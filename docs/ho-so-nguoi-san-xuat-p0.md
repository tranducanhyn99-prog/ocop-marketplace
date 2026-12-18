# Phase 3 · Quyết định triển khai của B

Nguồn: [phạm vi MVP](pham-vi-mvp.md), [T14 · #15](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/15), [T16 · #17](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/17), [T18 · #19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/19). Nhánh này chỉ chuẩn bị phần nghiệp vụ độc lập cho T14, chưa mở API, migration, màn hình hay cơ chế xác thực tạm.

## T14 — Hồ sơ người sản xuất (chờ T10)

- Producer khai báo nơi sản xuất thật bằng mã tỉnh/thành và địa chỉ sản xuất, không cần gian hàng. Địa chỉ giao nhận thuộc luồng riêng; không được dùng để xét thành viên HTX.
- HTX có thể nhập hộ trước khi có liên kết thành viên nếu đúng Producer đã cấp quyền cho đúng HTX. Khi tích hợp, server đọc quyền đang dùng và sự đồng ý còn hiệu lực từ dữ liệu đã lưu, không nhận cờ cho phép từ request. Danh mục mã tỉnh/thành cũng cần được kiểm tra phía server.
- Nhập hộ chỉ tạo bản nháp `pending`, không đổi hồ sơ chính thức. Chỉ đúng Producer xác nhận. Khi tích hợp PostgreSQL, cập nhật hồ sơ và đánh dấu bản nháp đã xác nhận trong **cùng giao dịch**, có điều kiện bản nháp vẫn đang chờ để thao tác đồng thời không áp dụng hai lần. Việc xác nhận bản nháp không thay cho kiểm duyệt của các luồng liên quan.

Chạy kiểm thử nghiệp vụ riêng: `npm test -- tests/producer-profile.test.ts` (không cần PostgreSQL). Sau T10 mới nối phiên thật, lưu dữ liệu và viết kiểm thử qua API/luồng màn hình.

## T16 — Liên kết thành viên (chờ T14 và T15)

- Cho phép nhiều lời mời/yêu cầu đang chờ. Khi bên nhận đồng ý, so mã tỉnh/thành của nơi sản xuất đã xác nhận với mã tỉnh/thành HTX và kiểm tra lại điều kiện kích hoạt.
- Bảo vệ tối đa một liên kết hiệu lực mỗi Producer ngay trong PostgreSQL, ví dụ unique index có điều kiện trên các liên kết đang hiệu lực. Ca nghiệm thu: hai HTX cùng đủ điều kiện, hai yêu cầu chấp thuận đồng thời, chỉ một thành công; giữ lịch sử tham gia/rời HTX.
- Liên kết thành viên không tự động liên kết sản phẩm; việc đó thuộc T21.

## T18 — Trang công khai (chờ T15)

- T15 cung cấp phiên bản công khai đã duyệt. T18 chỉ đọc bản đó; khi bản sửa chờ duyệt, tiếp tục hiển thị bản đã duyệt trước cho gian hàng đang hoạt động. Không trả đường dẫn tệp riêng, dữ liệu thành viên hay tài khoản nhận tiền.
- Nhãn “gian hàng mới” tính 30 ngày từ lần kích hoạt đầu tiên, không làm mới khi sửa hồ sơ. Kiểm thử có/không có ảnh đã duyệt, sản phẩm hoặc chứng nhận, và hai phía của mốc 30 ngày.
