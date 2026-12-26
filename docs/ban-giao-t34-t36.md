# Bàn giao nghiệm thu nội dung và trang chủ · T34/T36

Đối chiếu [checklist minh chứng #91](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/91) với [T34 #35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/35) và [T36 #37](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/37). PR #90 chỉ bàn giao phần đã triển khai dưới đây; cả hai ticket vẫn mở.

## Kiểm tra phần đã có trong #90

Chuẩn bị PostgreSQL test theo [README](../README.md#kiểm-thử-tích-hợp-với-postgresql), chạy migration, seed và build. Chạy `npm run test:e2e -- tests/e2e/phase-4.spec.ts` trên desktop và mobile. Kịch bản giả lập công bố sản phẩm, xác minh/thu hồi OCOP và kiểm tra sao chép liên kết, QR sản phẩm, trang bộ sưu tập và khối trang chủ có dữ liệu duyệt. Kiểm tra thủ công các bước còn lại bằng dữ liệu giả lập:

| Phần | Cách kiểm tra và kết quả cần thấy |
| --- | --- |
| T34 · Bộ sưu tập cấu hình trong mã, FAQ | Mở `/bo-suu-tap`, thử một bộ có hàng và một bộ trống. Kiểm tra chỉ sản phẩm đã công bố và đủ điều kiện xuất hiện, mục trống không tạo thẻ, “Xem toàn bộ kết quả” giữ bộ lọc, mục FAQ mở được. |
| T34 · Chia sẻ và QR | Trên `/san-pham/<id>`, bấm “Sao chép liên kết”, đối chiếu URL được hiển thị và đích của nút Facebook. “Mở Zalo để dán liên kết” chỉ mở Zalo; tự dán URL để thử, không coi đây là chia sẻ trực tiếp. QR sản phẩm mở trang `/san-pham/<id>`; QR lô mở `/truy-xuat/<id>` của lô tương ứng. Để quét từ điện thoại khác, dùng `MV_PUBLIC_ORIGIN` trỏ đến máy chủ mà thiết bị truy cập được. |
| T36 · Mùa vụ, OCOP, điều hướng | Mở `/` ở hai kích thước màn hình; trong “Khám phá danh mục đã công bố”, mở một thẻ sản phẩm và các liên kết vùng miền/HTX. Trên DB không có sản phẩm phù hợp, khối tương ứng không tạo thẻ. Với chứng nhận OCOP cuối cùng của sản phẩm bị thu hồi hoặc hết hạn, sản phẩm không còn trong khối OCOP đã công bố. Giỏ và phần giao diện mẫu Phase 1 không phải bằng chứng cho khối dữ liệu này. |

## Phần tách để nghiệm thu sau #90

| Nơi nghiệm thu | Phụ thuộc và trách nhiệm | Kịch bản kiểm tra khi triển khai |
| --- | --- | --- |
| **T34 #35** · Quản trị nội dung | T34 sở hữu tạo/sửa, duyệt, công bố và ẩn bài viết, câu chuyện HTX và bộ sưu tập, liên kết nội dung với địa phương/HTX/sản phẩm công khai. Dùng hồ sơ HTX được duyệt của [T18 #19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/19) và bản sản phẩm được duyệt của [T22 #23](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/23); FAQ hiện tại không thay cho quản trị nội dung và chính sách. | Với tài khoản được cấp quyền, tạo bài gắn đủ ba đối tượng; khách không thấy nháp hoặc bản sửa chưa duyệt. Duyệt và công bố để kiểm tra liên kết đúng; ẩn bài và kiểm tra khách không còn truy cập. Thử tài khoản không có quyền và sản phẩm chưa duyệt. |
| **T34 #35** · Chia sẻ trực tiếp qua Zalo | Giữ phần chia sẻ Zalo trực tiếp là tiêu chí chưa nghiệm thu của T34; PR #90 chỉ có mở Zalo để dán URL thủ công. | Trên thiết bị hỗ trợ, xác nhận thao tác chia sẻ gửi đúng URL sản phẩm công khai mà không cần tự dán; kiểm tra phương án sao chép khi không hỗ trợ. |
| **T36 #37** · Khối bài viết và điều hướng mua sắm | T36 hiển thị bài đã công bố từ **T34 #35**, không bổ sung luồng duyệt riêng. Trang chi tiết và lọc theo địa chỉ đối chiếu [T31 #32](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/32) và [T33 #34](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/34); giỏ dùng dữ liệu thật của môi trường demo theo [T37 #38](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/38). | Với bài công bố và bài nháp, trang chủ chỉ chọn bài công bố và liên kết mở đúng bài. Khi ẩn hết bài, không tạo thẻ mẫu. Thử giỏ và điều hướng với địa chỉ có/không hỗ trợ trên cả desktop và mobile. |
| **T36 #37** · Khối bán chạy | T36 hiển thị xếp hạng từ dữ liệu đơn demo đã ghi nhận theo [T40 #41](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41), mốc hoàn thành của [T51 #52](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/52) và dữ liệu tiền hàng thực bán sau hoàn/hủy của [T56 #57](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57). Không dùng catalog/giỏ mẫu để giả lập xếp hạng. | So sánh các sản phẩm có lượng bán khác nhau; kiểm tra ca đơn hủy/hoàn, đơn chưa hoàn thành và sản phẩm không còn đủ điều kiện hiển thị. Trên DB không có giao dịch đủ điều kiện, không hiện thẻ bán chạy giả. |

Tổng duyệt desktop/mobile tại [T68 #69](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/69) không thay cho nghiệm thu riêng ở #35 và #37.

## T34 · Kiểm tra Zalo trên điện thoại thật (PR #111)

Ngày 2026-12-27, B xác nhận đã gửi liên kết qua Zalo và mở đúng **Cà phê thử nghiệm CF-587debfe** trên điện thoại và PC. [Ảnh PC](../tests/evidence/TV_B/T34/zalo-product-desktop.png) giữ thanh địa chỉ và phần trang sản phẩm; đã cắt các tab và thanh trạng thái. Ảnh chứng minh trang đích, không ghi lại thao tác gửi trong Zalo. Chrome hiển thị `Not secure` trên HTTPS nội bộ; không dùng kết quả này để xác nhận chứng chỉ được thiết bị tin cậy. Chưa ghi phiên bản hệ điều hành, trình duyệt hoặc Zalo. Playwright giả lập Web Share và không thay thế bước kiểm tra ứng dụng thật.

Khi có môi trường HTTPS demo riêng đã được cho phép, dùng dữ liệu giả và đặt `MV_PUBLIC_ORIGIN` đúng origin HTTPS đó; không công bố môi trường hoặc dùng thông tin thật. Trên điện thoại có Zalo và tài khoản thử do B kiểm soát:

1. Mở trang sản phẩm công khai `/san-pham/<id>` bằng HTTPS, ghi thiết bị, hệ điều hành và phiên bản trình duyệt; ghi URL sản phẩm và URL truy xuất của một lô mẫu `/truy-xuat/<id>` để đối chiếu.
2. Chọn **Chia sẻ qua ứng dụng → Zalo**, gửi cho tài khoản thử mà không dán thủ công. Trên bên nhận, mở liên kết và xác nhận đúng sản phẩm, không phải URL truy xuất hay QR lô.
3. Mở lại chia sẻ rồi hủy; xác nhận trang vẫn hoạt động. Trên thiết bị/trình duyệt không hỗ trợ Web Share, chọn chia sẻ rồi sao chép URL được hiển thị và kiểm tra URL đó.
4. Ghi ngày, thiết bị, phiên bản hệ điều hành/trình duyệt/Zalo, kết quả từng bước, URL đã đối chiếu và ảnh hoặc video che thông tin cá nhân. Nếu không thực hiện được, ghi chính xác bước bị chặn và thông báo thực tế; không đánh dấu đạt.

Kiểm thử tự động: `PLAYWRIGHT_PORT=36534 npm run test:e2e -- tests/e2e/phase-4.spec.ts` sau migration, seed và build với PostgreSQL test riêng. Desktop và mobile kiểm tra URL truyền vào Web Share, hủy, fallback và phân biệt URL sản phẩm với trang truy xuất lô; không thay cho thử điện thoại thật.
