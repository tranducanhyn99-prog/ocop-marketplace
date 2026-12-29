# T68 · Tổng duyệt Miền Việt theo hai vai

Mở [phiếu tổng duyệt T68](t68-phieu-tong-duyet.md) để lưu bản điền riêng, kết nối điện thoại và ghi kết quả từng tiêu chí.

Đây là kịch bản thực hành. [Bằng chứng tự động](../tests/evidence/TV_A/T67-T68/README.md) ghi riêng phần đã kiểm tra. Mỗi lần bắt đầu lại, dùng [T67](t67-demo.md) để khôi phục dữ liệu rồi mở hai hồ sơ trình duyệt riêng. Chỉ chạy trên máy thử. Dùng tiền, chứng nhận và mã vận đơn giả lập. Không chuyển khoản.

## Phân vai

Đăng nhập tại `/tai-khoan`. Ghép tên trong bảng với `@example.org`, dùng mật khẩu giả lập `MienViet-demo-2026` từ T63 rồi chọn vai trò tại `/khong-gian`. Kiểm tra cả vai trò và gian hàng sau mỗi lần chuyển.

| Người | Tên tài khoản | Vai trò và thao tác |
| --- | --- | --- |
| A | Khách chưa đăng nhập | Tìm Cốm Hà Nội và quét QR. Kiểm tra không lộ hồ sơ, đơn hay địa chỉ cá nhân. |
| A | demo-chuthe-1 | CooperativeManager kiểm tra liên kết, Seller quản lý sản phẩm và đơn. |
| A | demo-thanhvien-1 | Producer đối chiếu sản phẩm và nguồn gốc. |
| A | demo-order | OrderStaff xác nhận đơn và kiểm tra trạng thái. |
| A | demo-warehouse | WarehouseStaff đối chiếu lô thực xuất, số lượng và cách ly. |
| B | demo-buyer, demo-buyer-2 | Customer đặt hàng, tranh tồn, nhận và đánh giá. |
| B | demo-finance | FinanceStaff đối chiếu giao dịch, hoàn, hoa hồng, kỳ chi. |
| B | demo-support | SupportStaff theo dõi khiếu nại và ca quá hạn. |
| B | demo-moderator | Moderator kiểm tra hồ sơ OCOP. |
| B | demo-admin | Admin đối chiếu vi phạm và báo cáo vận hành. |
| B | demo-superadmin | SuperAdmin xem nhật ký thay đổi. |

## Luồng chính và năm ngoại lệ

1. B tự khởi động từ bản sao sạch theo hướng dẫn của A. Kiểm tra readiness, reset hai lần, số lượng mẫu và phục hồi sang DB khác. Ghi lỗi trước khi thay đổi cấu hình. Đợt sau đổi người cài.
2. A giới thiệu HTX đầu tiên, thành viên, lô và thông tin chứng nhận. T63 đã tạo sẵn dữ liệu. Để kiểm chứng khâu đăng ký, duyệt, nhập lô từ đầu, dùng hồ sơ thử mới và đối chiếu bằng chứng các ticket tương ứng. Không tính dữ liệu tạo sẵn là thao tác nhập mới.
3. B tìm lần lượt Dâu tây, Cà phê và Mật ong có nhãn mô phỏng. Chọn đúng ba SKU KICH-BAN-DAU, KICH-BAN-CA-PHE, KICH-BAN-MAT-ONG. Thêm mỗi loại một hộp, vào /dat-hang, chọn tuyến 6 giờ và bấm **Xem đơn dự kiến**. Chọn COD cho từng đơn.
4. A vào /don-ban, lần lượt xác nhận đơn, tạo mã vận đơn, bàn giao, đối chiếu lô và xác nhận giao đủ mẫu. B kiểm tra thu riêng 230.000 và 320.000 đồng, vào /don-hang xác nhận nhận đủ, đánh giá cà phê, mở QR và kiểm tra đúng lô. Mã loopback chỉ mở trên máy chạy demo, dùng chế độ mobile để thử tại chỗ.
5. Đổi vai. Chạy lại sau reset với VietQR chung 550.000 đồng rồi COD dâu và VietQR 320.000 đồng. Dùng nút gửi kết quả thanh toán mẫu. Đối chiếu biến động doanh thu 550.000, phí 16.500 và tiền người bán 533.500 đồng. Tách đơn vừa đặt khỏi số liệu lịch sử tháng 1. [Hướng dẫn T64](../tests/evidence/TV_A/T64/README.md) kiểm tra cả chốt kỳ trong giao dịch hoàn tác.
6. Khôi phục trước mỗi ngoại lệ. A tạo điều kiện, B kiểm tra kết quả, sau đó đổi vai. Với mốc thời gian và tranh chấp đồng thời, dùng [bộ T66 trên DB test riêng](../tests/evidence/TV_A/T66/README.md), không chỉnh giờ máy hoặc dùng DB demo đang trình diễn.

| Tình huống | Thao tác và dấu hiệu đạt |
| --- | --- |
| Tranh tồn | Hai hồ sơ mua 4/5 hộp Dâu tranh tồn cùng lúc. Một đơn 920.000 đ thành công. Khách còn lại chỉ thấy 1 hộp, tự chọn lại 230.000 đ. |
| Ngoài vùng | Chọn tuyến 36 giờ. Dâu ở lại giỏ, phần còn lại 320.000 đ, không thể đặt riêng dâu. |
| Hết hạn OCOP | Kiểm tra chặn giao, nhắc 12 giờ, chuyển CSKH 24 giờ, hủy 48 giờ. Kiểm tra đơn đang giao và phản hồi cũ. |
| Hủy một phần | Hủy dâu sau tạo vận đơn trước bàn giao từ hai tab. Chỉ hoàn 230.000 đ một lần. Sau bàn giao không tự hủy đơn còn lại. |
| Thu hồi | Tại kho cách ly LO-THU-HOI-A. Đối chiếu cảnh báo QR và đơn liên quan, giữ nguyên LO-THU-HOI-B. |

## Báo cáo

Sau khi kết thúc đặt hàng, chuẩn bị môi trường Node trong [T67](t67-demo.md). Đóng các phiên đang ghi. Lệnh đầu xóa dữ liệu của buổi thử. Lệnh sau chốt kỳ giả lập ngày 26/01/2026 rồi cách ly lô A qua nghiệp vụ xử lý vi phạm. Chỉ chạy một lần sau reset.

```powershell
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
node --import tsx scripts/demo-reports.ts
```

Tại /bao-cao, lọc theo [bảng 14 báo cáo](../tests/evidence/TV_A/T67-T68/README.md#14-báo-cáo). Một người đọc số liệu, người còn lại đối chiếu Excel và PDF, kiểm tra không tải chéo gian hàng. Kiểm tra vai trò bị từ chối trong phiên người mua. Chạy tự động bằng `npx playwright test --config=playwright.demo.config.ts reports.spec --workers=1`. Lệnh này reset cả trước và sau khi chạy. Khôi phục lần nữa nếu muốn quay về luồng mua hàng.

## Biên bản cần hai người xác nhận

| Mục | Kết quả thực tế |
| --- | --- |
| Ngày, SHA, URL CI, người cài và người quan sát | Chưa ghi nhận |
| Máy sạch, trình duyệt, điện thoại thật, khôi phục DB và tệp | Chờ thực hành độc lập |
| Hai lượt đổi vai, thời lượng, lỗi và cách tái hiện | Chưa tổng duyệt |
| So khớp từng tiêu chí [#1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1) và tệp xuất | Dùng bảng đối chiếu trong minh chứng, ghi chênh lệch từng mục |
| Quyết định của A và B | Chưa nghiệm thu |

Ghi ngày, SHA và liên kết bằng chứng vào hai nhật ký sau buổi thử. Chỉ chốt P0 khi đã kiểm tra đủ tiêu chí, CI đạt, không còn lỗi chặn và hai thành viên đã xác nhận.
