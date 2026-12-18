# Miền Việt · Kiểm tra nguyên mẫu T02

## T04 · Giao diện dùng API

Chạy `npm ci` và `npm run dev`. Mở [trang chủ](http://localhost:3000/). Dữ liệu mẫu từ [API sản phẩm](http://localhost:3000/api/demo/products) dùng chung cho lưới mua sắm và bảng trong Kênh HTX, Quản trị.

- Điện thoại có hai cột và năm mục điều hướng dưới. Máy tính có bốn cột và thanh bên thu gọn trong khu vận hành. Nhấn Tab để kiểm tra viền focus. Thử gửi tên sản phẩm toàn khoảng trắng để kiểm tra lỗi.
- Trong DevTools, giảm tốc độ mạng để thấy trạng thái tải. Chặn `*/api/demo/products`, tải lại, bỏ chặn và bấm **Thử lại**. Các ca trả về danh sách rỗng, lỗi và dữ liệu sai cấu trúc được mô phỏng bằng `npm test -- tests/storefront.test.tsx`.

[Mua sắm trên điện thoại](t04-mobile.webp) · [Quản trị trên máy tính](t04-admin.webp)

## T02 · Mua hàng và nhập hộ

Chạy `npm ci`, `npm run dev` rồi mở [trang chủ](http://localhost:3000/). Dữ liệu mẫu chỉ tồn tại trong phiên trang hiện tại. Tải lại để khởi tạo lại giỏ và hồ sơ. Các vai trò phục vụ trình diễn.

[Điện thoại](t02-390.webp) · [Máy tính](t02-1280.webp)

## Người mua

1. Chọn dâu tây, thêm hai hộp vào giỏ, quay lại và dùng dấu cộng thêm một gói cà phê và một chai mật ong.
2. Mở giỏ và đổi địa chỉ sang Hà Nội. Dâu tây báo ngoài vùng giao, đơn thường vẫn hiện phí, nút xem tóm tắt bị khóa.
3. Chọn Đà Lạt và xem tóm tắt. HTX Đồi Nắng giao hai đơn, thu 230.000 ₫ và 320.000 ₫, tổng cộng 550.000 ₫.

## HTX và kiểm duyệt

1. Chọn Kênh HTX hoặc Tài khoản → HTX. Nhập tên sản phẩm và gửi thành viên xác nhận.
2. Chuyển sang Thành viên và xác nhận. Chuyển sang Kiểm duyệt để xem hàng chờ duyệt.
3. Yêu cầu bổ sung với lý do “Ghi rõ vùng trồng”. Quay về HTX để đọc lý do, sửa tên và gửi lại. Sau lần xác nhận tiếp theo, chọn Duyệt sản phẩm.

Ảnh minh họa từ Unsplash · [Phong cảnh](https://images.unsplash.com/photo-1469474968028-56623f02e42e) · [Dâu](https://images.unsplash.com/photo-1464965911861-746a04b4bca6) · [Cà phê](https://images.unsplash.com/photo-1447933601403-0c6688de566e) · [Mật ong](https://images.unsplash.com/photo-1587049352851-8d4e89133924) · [Bơ](https://images.unsplash.com/photo-1523049673857-eb18f1d7b578) · [Cam](https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b) · [Nho](https://images.unsplash.com/photo-1537640538966-79f369143f8f) · [Táo](https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6) · [Dưa](https://images.unsplash.com/photo-1587049352846-4a222e784d38)
