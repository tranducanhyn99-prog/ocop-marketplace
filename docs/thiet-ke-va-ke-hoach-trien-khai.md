# Miền Việt · Thiết kế và kế hoạch trình diễn P0

Các quyết định 151–170 bổ sung cho [phạm vi MVP](pham-vi-mvp.md) và [kiến trúc hệ thống](kien-truc-he-thong.md). Tên dự án trên GitHub vẫn là `ocop-marketplace`.

## Nhận diện (151–155)

| Câu | Quyết định |
| --- | --- |
| 151 | **Miền Việt** là tên thương hiệu cho sàn kết nối người mua với HTX và người trực tiếp sản xuất đặc sản, sản phẩm OCOP và hàng thủ công địa phương. |
| 152 | Khẩu hiệu **“Tinh hoa địa phương, kết nối mọi miền”**. |
| 153 | Giao diện mua sắm hiện đại, ưu tiên ảnh chân thực của sản phẩm và vùng sản xuất. Dùng họa tiết văn hóa bản địa có chọn lọc. |
| 154 | Dùng bảng màu bên dưới. Giữ nền trắng cho danh sách sản phẩm và khu vực quản trị. |
| 155 | Dùng Be Vietnam Pro cho giao diện, Lora cho tiêu đề câu chuyện sản vật, bài viết và nội dung văn hóa. Logo cách điệu chữ M với ruộng bậc thang và đường nét chiếc lá. Dùng Lucide Icons. |

| Màu | Mã | Cách dùng |
| --- | --- | --- |
| Xanh rừng | `#14532D` | Nhận diện chính và nút hành động chính |
| Xanh lá | `#4D7C0F` | Điểm nhấn nông nghiệp |
| Cam đất | `#C65D21` | Điểm nhấn mua sắm và ưu đãi |
| Vàng lúa | `#D4A039` | Chi tiết nhận diện và huy hiệu OCOP |
| Kem nhạt | `#FAF8F3` | Nền trang |
| Than đậm | `#20251F` | Văn bản |

Chỉ hiển thị huy hiệu và hạng sao OCOP trên sản phẩm thuộc phạm vi chứng nhận đã xác minh, còn hiệu lực. Hiển thị sao đánh giá của người mua với nhãn riêng.

## Trải nghiệm người dùng (156–165)

| Câu | Quyết định |
| --- | --- |
| 156 | Thiết kế từ màn hình điện thoại, sau đó thích ứng với máy tính bảng và máy tính. |
| 157 | Trang chủ kết hợp mua sắm, khám phá vùng miền, sản phẩm OCOP đã xác minh, HTX và câu chuyện sản vật. |
| 158 | Thanh điều hướng dưới trên điện thoại gồm Trang chủ, Khám phá, Giỏ hàng, Thông báo và Tài khoản. |
| 159 | Danh sách sản phẩm có bộ lọc và sắp xếp. Hiển thị hai cột trên điện thoại, bốn đến năm cột trên máy tính tùy chiều rộng. |
| 160 | P0 có Mua ngay, Thêm vào giỏ, Mua lại, lưu địa chỉ và tóm tắt từng đơn trước khi xác nhận. Các thao tác mua đều áp dụng điều kiện giao và kiểm tra tồn hiện tại. |
| 161 | Ba không gian gồm khu mua sắm, trung tâm người bán và HTX, khu quản trị sàn. |
| 162 | Khu vận hành có thanh bên thu gọn được, thanh công cụ, bảng dữ liệu, biểu đồ, bộ lọc, tìm kiếm và thao tác hàng loạt theo quyền. |
| 163 | Người sản xuất dùng biểu mẫu tiếng Việt theo bước, lưu bản nháp, xem trước sản phẩm và nhận hướng dẫn sửa tại trường bị lỗi. |
| 164 | P0 dùng giao diện sáng. P1 bổ sung giao diện tối, ưu tiên khu quản trị. |
| 165 | P0 có hệ thống thiết kế dùng chung cho màu, kiểu chữ, khoảng cách, nút, biểu mẫu, bảng, trạng thái, hộp thoại và khả năng tiếp cận. |

### Thứ tự nội dung trang chủ

1. Logo, tìm kiếm, địa chỉ giao hàng và giỏ hàng.
2. Điều hướng Danh mục · Vùng miền · OCOP · HTX · Bài viết.
3. Ảnh giới thiệu đặc sản Việt Nam.
4. Danh mục sản phẩm.
5. Đặc sản đang vào mùa.
6. Sản phẩm OCOP đã xác minh.
7. Khám phá theo vùng miền.
8. Hợp tác xã tiêu biểu.
9. Sản phẩm bán chạy.
10. Câu chuyện sản vật.
11. Chân trang với Chính sách, Hỗ trợ và Liên hệ.

| Khu vực | Đường dẫn dự kiến |
| --- | --- |
| Trang chủ và khám phá | `/`, `/vung-mien`, `/ocop`, `/hop-tac-xa` |
| Sản phẩm và truy xuất lô | `/san-pham/[slug]`, `/truy-xuat/[code]` |
| Tài khoản | `/tai-khoan` |
| Người bán và HTX | `/seller`, `/seller/cooperative` |
| Quản trị sàn | `/admin` |

## Dữ liệu và phương pháp triển khai (166–170)

| Câu | Quyết định |
| --- | --- |
| 166 | Bộ dữ liệu mẫu gồm 10 HTX, 5 đơn vị sản xuất độc lập, 80–100 sản phẩm, ít nhất 10 địa phương và 200 đơn hàng. Minh họa đủ 12 vai trò, gồm khách chưa đăng nhập. |
| 167 | Dùng địa danh và nhóm đặc sản có thật. Gắn nhãn giả lập cho HTX, hồ sơ, chứng nhận, giao dịch và thông tin cá nhân mẫu. |
| 168 | Chuẩn bị tài khoản theo vai trò, dữ liệu cho từng tình huống và hướng dẫn trình diễn. Cho phép khôi phục dữ liệu ban đầu trong môi trường demo riêng, không ảnh hưởng dữ liệu khác. |
| 169 | Nhóm có thể dựng trực tiếp bộ thành phần và các màn hình chính bằng mã nguồn hoặc dùng công cụ thiết kế tùy chọn như Stitch. Bản chạy được có thể dùng làm nguyên mẫu để review và tái sử dụng khi tích hợp vào Next.js. |
| 170 | Chia P0 thành các chặng có thể chạy thử. Theo dõi công việc bằng GitHub Issues, phát triển theo TDD, kiểm thử và rà soát mã sau từng phần. |

## Kịch bản trình diễn P0

Dùng cùng một lô hàng từ lúc nhập kho đến lúc đối chiếu doanh thu. Có thể dùng các mức giá đã minh họa trong [quy tắc tách đơn](pham-vi-mvp.md#tách-đơn-và-thu-cod-trong-cùng-một-gian-hàng).

| Bước | Thao tác | Kết quả cần thấy |
| --- | --- | --- |
| 1 | Đại diện HTX nộp hồ sơ. Kiểm duyệt viên xét duyệt. | Gian hàng và trang HTX được kích hoạt khi hồ sơ đạt yêu cầu. |
| 2 | HTX và người sản xuất cùng địa phương xác nhận tư cách thành viên, sau đó xác nhận riêng sản phẩm liên kết. | Hiển thị đúng người sản xuất và HTX chịu trách nhiệm bán. |
| 3 | HTX gửi sản phẩm địa phương và sản phẩm có hồ sơ OCOP. Kiểm duyệt viên kiểm tra nguồn gốc, phạm vi và thời hạn chứng nhận. | Sản phẩm địa phương đủ điều kiện được bán. Chỉ sản phẩm OCOP đã xác minh còn hiệu lực có huy hiệu. |
| 4 | Người sản xuất ghi nhật ký. Nhân viên kho nhập lô theo SKU và tạo mã QR truy xuất. | Tồn khả dụng thay đổi. Khách quét QR xem được phần hồ sơ đã công bố. |
| 5 | Khách tìm đặc sản theo địa phương, xem HTX và thêm dâu tây, cà phê, mật ong của cùng HTX. Đăng nhập và xác minh điện thoại khi đặt lần đầu. | Ở địa chỉ đủ điều kiện, khách thấy hai đơn trước khi bấm xác nhận. |
| 6 | Khách chọn COD cho cả hai đơn và xác nhận một lần. | Dâu tây thu 230.000 đồng. Cà phê và mật ong thu 320.000 đồng. Mỗi đơn giữ tồn, có hạn xử lý và thu tiền riêng. Có thể chạy lại với thanh toán chung 550.000 đồng hoặc chọn riêng từng đơn. |
| 7 | HTX xác nhận, kho soạn hàng theo FEFO và ghi lô thực xuất. Mô phỏng bàn giao, giao đủ và thu hộ từng đơn. | Mỗi đơn có vận đơn, lịch sử giao và kết quả thu tiền độc lập. |
| 8 | Người mua xác nhận nhận đủ, quét QR trên hàng đã nhận và đánh giá. | Mã lô trùng với lô thực xuất. Đánh giá gắn với dòng hàng đã mua. |
| 9 | Nhân viên tài chính chạy kỳ đối soát mẫu. HTX và quản trị viên xem báo cáo. | Đối chiếu tiền hàng, phí giao, hoa hồng, số tiền chi trả và doanh thu thành viên theo lô. |

### Năm tình huống ngoại lệ phải trình diễn được

| Tình huống | Dấu hiệu nghiệm thu |
| --- | --- |
| Hai người cùng mua lượng tồn cuối | Còn 5 hộp, mỗi người đặt 4. Chỉ một yêu cầu giữ đủ 4 hộp. Người còn lại thấy còn 1 hộp và tự quyết định có đổi số lượng hay không. |
| Chứng nhận OCOP hết hạn thông thường | Gỡ huy hiệu và ngừng nhận đơn mới cho sản phẩm chờ xét lại. Đơn chưa bàn giao chờ người mua quyết định, nhắc sau 12 giờ, chuyển CSKH sau 24 giờ và hủy sau 48 giờ nếu chưa phản hồi. Đơn đang vận chuyển tiếp tục giao và người mua được thông báo. |
| Dâu tây ngoài vùng giao | Giữ dâu trong giỏ kèm lý do. Tính lại phí và tổng để khách xác nhận phần còn giao được. Khóa đặt hàng khi toàn bộ giỏ đều không thể giao. |
| Khách hủy sau khi HTX xác nhận | Dù đã đóng gói hoặc có mã vận đơn, khách tự hủy ngay trước lúc bên vận chuyển thực nhận. Giải phóng tồn và hoàn khoản đã thu đúng một lần cho đơn bị hủy. Đơn còn lại tiếp tục. Sau bàn giao, khóa tự hủy. |
| Cách ly và thu hồi một lô | Ngừng cấp hàng từ lô đó, xác định tồn và các đơn bị ảnh hưởng kể cả đã giao, thông báo cho người mua và hiện cảnh báo trên QR. Các lô khác vẫn được xét độc lập. |

## Mười chặng có thể chạy thử

| Chặng | Kết quả có thể kiểm tra |
| --- | --- |
| 1. Nền tảng | Chạy ứng dụng Next.js bằng npm và PostgreSQL bằng Docker Compose; dùng giao diện và ảnh mẫu cục bộ, không cần tài khoản Cloudinary. CI kiểm tra build, lint và test. |
| 2. Tài khoản | Đăng nhập, chuyển vai trò đã cấp, kiểm tra phạm vi truy cập và quản lý địa chỉ. |
| 3. Gian hàng và HTX | Nộp, duyệt hồ sơ, kích hoạt gian hàng, mời nhân viên và xác nhận liên kết thành viên. |
| 4. Danh mục và OCOP | Tạo biến thể, liên kết sản phẩm, kiểm tra trùng, duyệt nguồn gốc và xử lý vòng đời chứng nhận. |
| 5. Kho và truy xuất | Nhập lô, xem tồn, ghi nhật ký, quét QR, cách ly và truy tìm lô. |
| 6. Khám phá | Duyệt trang chủ, vùng miền, HTX, mùa vụ và bài viết. Tìm kiếm, lọc, xem chi tiết, yêu thích, theo dõi và hỏi đáp. |
| 7. Đặt hàng | Kiểm tra vùng giao, tách đơn, giữ tồn và thanh toán thử nghiệm chung hoặc riêng. |
| 8. Giao hàng và hậu mãi | Xác nhận, soạn hàng, hủy, giao nhận, mua lại, đánh giá, khiếu nại, đổi trả và hoàn tiền. |
| 9. Đối soát và quản trị | Đối chiếu doanh thu, chi trả mẫu, xem dashboard, xuất báo cáo theo quyền, xử lý vi phạm và kiểm tra nhật ký. |
| 10. Trình diễn | Khôi phục dữ liệu mẫu, chạy lại luồng chính và năm ngoại lệ, kiểm thử đầu cuối, tối ưu và triển khai bản demo cục bộ. |

Các chặng là mốc trình diễn. Mỗi ticket triển khai một hành vi có thể kiểm tra từ giao diện đến dữ liệu. Tích hợp thông báo, nhật ký và kiểm soát quyền vào từng nghiệp vụ liên quan.

Xem [kế hoạch P0 cho nhóm hai người](ke-hoach-p0-hai-thanh-vien.md) để chọn ticket trên GitHub, xem thứ tự làm song song, điểm cần ghép kết quả và trách nhiệm review chéo.
