# Quyết định nghiệp vụ P0 · Phase 7–9

Người dùng đã đồng ý Q1–Q7. Các điểm giao giữa ticket A/B bên dưới cần A đối chiếu khi review hợp đồng API và kiểm thử. Tài liệu này không thay cho nghiệm thu hoặc thay đổi trạng thái Issue.

| Mục | Quyết định | Ticket |
| --- | --- | --- |
| Q1 | CI và demo cục bộ dùng adapter mô phỏng. Nếu nghiệm thu VNPAY Sandbox end-to-end, chạy riêng với cấu hình sandbox; kết quả mô phỏng không thay cho kết quả qua VNPAY. Không dùng tiền thật. | [T42 #43], [T44 #45] |
| Q2 | Dùng chung hợp đồng từ dự kiến đơn đến xác nhận: nhóm đơn, dòng chưa giao được và lý do, phí, ETA, tổng từng đơn. Khi xác nhận, kiểm lại giá, quyền bán, tuyến và tồn; nếu dữ liệu thay đổi, hiển thị phần thay đổi để khách xác nhận lại. | [T39 #40], [T40 #41] |
| Q3 | Tạo mã vận đơn không phải bàn giao. Tự hủy và bàn giao thực tế dùng cùng ranh giới trạng thái; thao tác đồng thời chỉ một bên thành công. Ghi lô và số lượng thực xuất theo dòng đơn, không dùng đề xuất FEFO làm bằng chứng thực xuất. | [T46 #47], [T47 #48], [T50 #51], [T60 #61] |
| Q4 | Mặc định demo: cửa sổ đổi trả tính từ giao đủ, 24 giờ hàng tươi, 72 giờ hàng dễ vỡ, 7 ngày hàng thường; phản ánh an toàn vẫn tiếp nhận sau hạn. Chốt kỳ lúc 00:00 thứ Hai, giờ Việt Nam; dùng VND nguyên. | [T52 #53], [T57 #58], [T58 #59] |
| Q5 | Nếu thiếu tồn ở một nhóm trong lần xác nhận, không âm thầm tạo các đơn còn lại: không tạo đơn hoặc giữ tồn của lần xác nhận đó, giữ giỏ, chỉ rõ dòng bị ảnh hưởng và chờ khách xác nhận lại. Sau khi tạo thành công, từng đơn xử lý độc lập. | [T38 #39], [T40 #41] |
| Q6 | Chốt tỷ lệ hoa hồng lúc xác nhận đặt hàng; áp dụng cùng tỷ lệ khi hoàn một phần hay điều chỉnh sau chi trả. Tỷ lệ mới không tác động đơn cũ. | [T40 #41], [T56 #57], [T58 #59] |
| Q7 | Làm tròn hoa hồng đến đồng gần nhất. Nếu không xác minh được lô của phần hàng hoàn, phân bổ kế toán theo tỷ lệ số lượng đã giao và giới hạn phần còn lại của từng thành viên. Ưu tiên phần lẻ lớn nhất khi chia đồng dư, hòa thì theo mã thành viên cố định. Tổng phải bằng khoản hoàn; không sửa lịch sử lô thực xuất. | [T56 #57], [T60 #61], [T62 #63] |

## Cổng bắt đầu

[T38 #39] đang chờ [T28 #29] nghiệm thu. Ca đầu tiên dùng PostgreSQL thật: còn 5 hộp, hai yêu cầu đồng thời cùng đặt 4, đúng một yêu cầu giữ thành công và yêu cầu kia nhận tồn còn 1. Ca Q5 ở [T40 #41]: trong xác nhận gồm đơn dâu và đơn cà phê, nếu dâu hết tồn trước lúc chốt thì không tạo riêng đơn cà phê.

[T28 #29]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/29
[T38 #39]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/39
[T39 #40]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/40
[T40 #41]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41
[T42 #43]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/43
[T44 #45]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/45
[T46 #47]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/47
[T47 #48]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/48
[T50 #51]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/51
[T52 #53]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53
[T56 #57]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57
[T57 #58]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/58
[T58 #59]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/59
[T60 #61]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/61
[T62 #63]: https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/63
