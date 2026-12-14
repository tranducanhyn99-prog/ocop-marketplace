# Khảo sát hiện trạng sàn TMĐT sản phẩm địa phương và OCOP

**Chốt nguồn: 14/12/2026 · Phạm vi: Việt Nam · Phương pháp: khảo sát tài liệu và bề mặt công khai.**

## Tóm tắt để đưa vào báo cáo

Nhóm khảo sát sáu đối tượng theo ba cách kết nối cung–cầu: **(1) sàn nhận và điều phối giao dịch** (Buudien.vn theo quy chế; S-OCOP theo tài liệu công khai, chưa kiểm chứng đơn thật); **(2) nền tảng địa phương có danh mục/gian hàng và chuyển một phần việc xác nhận sang người bán** (ECDN; Grab là trường hợp khác, tận dụng hạ tầng giao dịch của ứng dụng); **(3) nhà bán lẻ tuyển chọn, tổ chức mua và hậu mãi tập trung** (FoodMap, OCOP Store). Ba cách có thể cùng xuất hiện nút mua, nhưng khác nhau ở bên chịu trách nhiệm chốt giá giao, cấp tồn, giao nhận, xử lý khiếu nại và đối soát.

Điểm cần nghiên cứu nhất không phải số tính năng mà là **liên kết từ tuyên bố nguồn gốc tới hàng giao thật**: chủ thể đứng tên → sản phẩm được công nhận → SKU bán → lô được xuất → vận đơn → người mua có quyền nhận thông báo khi sự cố xảy ra. Việc sàn duyệt gian hàng, hàng hóa hợp pháp và còn hiệu lực OCOP là ba câu hỏi khác nhau. Sản phẩm địa phương không mặc định là OCOP; xếp hạng OCOP cũng không thay thế hồ sơ chuyên ngành hay kiểm tra từng lô.

Với đồ án kết nối HTX và người mua, hướng hợp lý là **sàn B2C có kiểm duyệt, giỏ một người bán, giao theo vùng; chứng nhận và lô là dữ liệu lõi**. Chỉ mở RFQ (yêu cầu báo giá) dưới dạng luồng riêng khi nhu cầu B2B được xác nhận. Không cần xây ví, chuỗi lạnh toàn quốc hay hệ thống cấp chứng nhận. Dữ liệu dùng thử nên giả lập và gắn nhãn.

## Phạm vi và cách đọc

- Đơn vị so sánh: một nền tảng hoặc một chương trình cụ thể trên nền tảng, không đánh đồng Postmart cũ và Buudien.vn thành hai sàn, không giả định các cổng của Bưu điện đồng nhất tính năng.
- Chọn trường hợp có liên hệ trực tiếp với OCOP/đặc sản hoặc cho thấy một nghiệp vụ đối chứng. Không xếp hạng thị phần. Voso là đối chứng lịch sử, không nằm trong sáu trường hợp chính.
- Ký hiệu: **Q** = quan sát được trên bề mặt công khai; **C** = công bố/hướng dẫn/quy chế của đơn vị; **I** = diễn giải hoặc mô hình hóa; **?** = chưa kiểm chứng; **ĐX** = đề xuất cho đồ án; **PL** = văn bản pháp lý. C không có nghĩa đã chạy giao dịch; ? không có nghĩa không hỗ trợ.
- Không mở tài khoản, mua thử, gửi hồ sơ hay liên hệ nhà bán. Mục khảo sát thực địa là **bộ công cụ chưa triển khai**; không có số liệu người dùng giả làm kết quả.
- Nguồn chính thức và ngày sự kiện được ghi riêng. Giá, chính sách giao và độ khả dụng thay đổi theo hàng, địa chỉ, phiên bản ứng dụng và thời gian. Mức độ bằng chứng xem ở [nhật ký nguồn](06-nguon-va-bang-chung.md).

## Mục lục

| Tệp | Nội dung chính |
|---|---|
| [01](01-doi-sanh-nen-tang.md) | Sáu hồ sơ nền tảng, bằng chứng, điểm mạnh, giới hạn và ma trận đối sánh |
| [02](02-nghiep-vu-hien-trang.md) | As-is theo tác nhân; từ tiếp nhận người bán đến thu hồi/đối soát |
| [03](03-quy-tac-du-lieu-va-ngoai-le.md) | Quy tắc, ma trận trạng thái, từ điển dữ liệu, kiểm soát và ví dụ tiền |
| [04](04-khoang-trong-va-de-xuat-do-an.md) | Yêu cầu MVP, tiêu chí nghiệm thu, KPI và lộ trình |
| [05](05-phieu-khao-sat-va-phong-van.md) | Mẫu thao tác, phiếu người mua, phỏng vấn HTX và vận hành |
| [06](06-nguon-va-bang-chung.md) | Liên kết trực tiếp, bản ghi chứng cứ, giới hạn và việc cần xác minh |

Tài liệu gợi ý cho môn TMĐT; không thay thế rà soát pháp lý trước khi mở sàn thật. Không chỉnh sửa bài cũ, mã nguồn hay cấu hình dự án.
