# Khoảng trống nghiệp vụ và đề xuất cho đồ án

**ĐX**: giả thuyết thiết kế rút ra từ các ca đối chiếu, chưa phải kết quả phỏng vấn hay thiếu sót đã chứng minh của toàn thị trường. Dữ liệu chốt 14/12/2026. Đọc [01](01-doi-sanh-nen-tang.md), [02](02-nghiep-vu-hien-trang.md), [03](03-quy-tac-du-lieu-va-ngoai-le.md) trước khi quyết định phạm vi.

## 1. Khoảng trống → hướng xử lý

| Phát hiện/bằng chứng | Rủi ro với người dùng | Hướng kiểm chứng và ưu tiên |
|---|---|---|
| ECDN có trang vừa niêm yết OCOP vừa yêu cầu liên hệ chốt; Grab đưa OCOP vào ứng dụng hiện có | Gửi yêu cầu nhưng tưởng đơn/giá xác nhận; không đo được phần rơi giữa hai kênh | Dùng nhãn trạng thái và mã riêng cho yêu cầu, báo giá, đơn. Hỏi người bán thực sự nhận và phản hồi qua đâu. P0 cho tách nghĩa; RFQ P1 |
| S-OCOP công bố cơ chế chuẩn riêng; mẫu listing không đủ để suy ra chứng nhận nhà nước còn hiệu lực | “Đặc sản”, “xác minh bởi sàn” và “OCOP x sao” bị dùng chung | Xác minh tài liệu theo sản phẩm, hiển thị ngày kiểm, lưu lý do; không tự phong sao. P0 |
| Nền tảng Bưu điện và Grab có hỗ trợ tập huấn, tiếp nhận người bán | HTX nhỏ thiếu thời gian/nhân sự số hóa; dữ liệu cập nhật chậm | Mẫu nhập theo nhóm hàng, hỗ trợ nhập hộ nhưng người bán xác nhận; đo thời gian và lỗi nhập. P0 cho form, P1 cho nhập hàng loạt |
| FoodMap quy định theo hàng tươi, khô, chờ chín; các sàn khác có đồng kiểm/cơ chế riêng | Một SLA đổi trả cho mọi SKU gây tranh chấp, số liệu đối soát sai | Gắn phiên bản chính sách và nhóm hàng, lý do/ảnh chứng từ, phân cấp CSKH. P0 cho hàng khô, P1 cho hàng lạnh đã kiểm logistics |
| Quy chế công khai không mô tả chắc chắn kỳ trả, mức phí, giữ tiền, công thức hoàn | Dễ nói sai “đã chi”; lệch nhận chuyển khoản/COD | Tách trạng thái tiền–kiện–đơn, tải báo cáo thu hộ/đối tác để thử khớp. P0 mô phỏng; P1 tích hợp hợp lệ |
| Nhiều trang bày sản phẩm theo nguồn gốc nhưng chưa kiểm được khóa lô → dòng đơn | Khó khoanh vùng sự cố lô hoặc chứng minh nguồn gốc hàng thật | Hạn chế pilot ít SKU, bắt thao tác gán lô lúc soạn, test thu hồi từ một lô thật giả lập. P0 |

## 2. Chọn mô hình và phạm vi

**MVP đề xuất:** sàn trung gian B2C có kiểm duyệt; một giỏ/một người bán và một điểm xuất cho mỗi đơn, ưu tiên hàng khô đóng gói, 1–2 vùng giao, ~2–3 chủ thể và 8–12 SKU **dữ liệu minh họa**, không tuyên bố đã tuyển được đối tác. Cho phép cả “đặc sản địa phương” chưa OCOP (sau duyệt) và hàng OCOP đã khớp hồ sơ; không nhập nhằng bộ lọc. Có thể mock vận đơn và thanh toán bằng dữ liệu thử.

- **P0 khách:** lọc theo vùng/trạng thái OCOP, xem nguồn và thông tin xác minh; giá/vận chuyển/đổi trả trước khi chốt; giỏ một gian; xem đơn; gửi khiếu nại có mã.
- **P0 người bán:** hồ sơ, đăng listing và SKU; lưu tồn theo lô, xác nhận đơn, soạn bàn giao và cập nhật trạng thái trong phạm vi người bán.
- **P0 quản trị:** hàng chờ duyệt seller/listing/chứng nhận; nhật ký; chặn badge không hợp lệ; cách ly lô, tìm đơn bằng lô; CSKH và đối soát mẫu.
- **P1:** RFQ cho mua sỉ có báo giá đến hạn; giao nhiều kiện thật; kho nhiều điểm; dữ liệu đối tác, đồng bộ tồn có cam kết; nhóm hàng lạnh chỉ sau thử tuyến, đóng gói, thời gian và trách nhiệm.
- **Ngoài phạm vi trước khi đủ bằng chứng:** cấp sao OCOP, hứa toàn quốc mọi loại hàng, ví/giữ tiền thật, tự kết luận chứng nhận từ ảnh, live commerce, cross-border, ứng dụng native, AI đề xuất mà chưa có dữ liệu.

**Tổ chức trách nhiệm:** HTX xác nhận nguồn, thông tin sản phẩm và hàng; seller chốt tồn và bàn giao; moderator kiểm tài liệu; CSKH xử lý hồ sơ; người quản trị tài chính đối soát. Nếu một người làm nhiều vai trò trong demo, dùng tài khoản giả lập riêng và ghi hành động theo vai trò; quyền duyệt hồ sơ và đổi tài khoản chi trả không đồng nhất.

## 3. Kịch bản nghiệm thu có thể giao viết test

| ID | Thiết lập và hành động | Kết quả cần thấy | Truy vết |
|---|---|---|---|
| AC01 | Nhà cung cấp nhập hồ sơ/người bán thiếu giấy xác minh | Không public; trả lý do, bổ sung và duyệt có lịch sử | NV01, BR01 |
| AC02 | Sản phẩm địa phương đủ hồ sơ bán nhưng chưa được OCOP; sản phẩm có hồ sơ khớp | Bên thứ nhất không mang badge/lọc sao; bên thứ hai hiện đúng hạng và nguồn | NV02, BR02 |
| AC03 | Một phiên bản chứng nhận hết hiệu lực; bản khác có ngoại lệ chưa đối chiếu | Gỡ mọi tuyên bố hiển thị; không tự gia hạn; giữ snapshot đơn cũ và chờ quyết định | BR02–03 |
| AC04 | Còn một SKU, hai phiên cùng xác nhận mua | Chỉ một giữ thành công; phiên còn lại báo thiếu; hết hạn nhả đúng một lần | BR04, BR07 |
| AC05 | Tuyến không hỗ trợ SKU hoặc lô sắp hết hạn | Không cho chốt; thông báo lý do, không tạo hứa giao sai | BR06 |
| AC06 | Giá/phí đổi giữa giỏ và chốt | Hiện tổng mới và yêu cầu đồng ý lại; bản chốt không thay sau cập nhật giá | BR07 |
| AC07 | Cùng một thông báo thanh toán tới hai lần; một thông báo sai tiền/đến muộn | Cập nhật hợp lệ đúng một lần; sai/đến muộn -> tra soát, không xuất kho | BR08 |
| AC08 | Đơn COD đã giao, báo cáo đối tác chưa về | Hiện “đã giao/chờ đối soát”; không ghi đã chi nhà bán | BR09 |
| AC09 | Hai chai ở hai kiện; một kiện đã giao, một kiện chưa | Không báo giao đủ; CSKH thấy kiện còn lại và dòng liên quan | BR09, BR13 |
| AC10 | Khách báo sai hàng; hoàn một dòng sau giảm | Khớp giá snapshot, trừ đúng phần giảm/phí; lịch sử hoàn; chống hoàn trùng | BR10–11 |
| AC11 | Cách ly lô A nhưng cùng SKU có lô B hợp lệ | Khóa cấp phát A và liệt kê đơn bị ảnh hưởng; B chỉ bán nếu vẫn đủ điều kiện | BR12 |
| AC12 | Người bán A mở mã đơn B hoặc xem hồ sơ khách không trực thuộc | Không có quyền; không lộ PII qua báo lỗi, export hay nhật ký hiển thị | BR01, BR14 |
| AC13 | Báo giá đổi phiên bản hoặc hết hạn (P1) | Bản cũ không chấp nhận được; đếm RFQ và đơn riêng | BR15 |

## 4. KPI để có baseline, không tự đặt số liệu thực

| Chỉ số | Định nghĩa | Dữ liệu/sai lệch cần tránh |
|---|---|---|
| Tỷ lệ hồ sơ duyệt lần đầu | Số hồ sơ duyệt không bổ sung / hồ sơ có kết quả trong kỳ | Đếm theo hồ sơ, không theo lượt tải |
| Thời gian lên gian | Trung vị từ lần nộp đủ đến hoạt động; ghi P90; tách thời gian chờ bổ sung | Log các mốc cùng múi giờ |
| Chứng nhận có bằng chứng | Số listing hiện badge có hồ sơ được xác minh / tất cả listing hiện badge | Tách hết hạn, thu hồi, thiếu tài liệu; lấy snapshot ngày |
| Tỷ lệ hủy do thiếu hàng | Đơn hủy vì tồn / đơn đã gửi trong cohort | Ghi nguyên nhân chuẩn; không đếm chuyển lô thành hủy |
| Giao đúng hẹn | Đơn giao đủ trong khung cam kết / đơn đã giao đủ thuộc cohort | Tách kiện, phân tích hàng khô/tươi; không gọi là SLA pháp lý |
| Hậu mãi và truy xuất | Case/100 đơn đã giao; thời gian phản hồi đầu/kết thúc; dòng giao có lô / dòng cần lô | Phân theo lý do, không trộn trường hợp mở với hoàn tiền đã xong |
| Sai lệch đối soát | Dòng chưa khớp hoặc số chênh cuối kỳ trên tổng dòng/công nợ | Tách độ trễ báo cáo, chênh tiền và chưa đến kỳ; số tiền không có nghĩa doanh thu |
| Lead → đơn (nếu có RFQ) | RFQ duy nhất phát sinh đơn xác nhận / RFQ hợp lệ | Phiên bản báo giá không làm tăng mẫu số, khai riêng đơn ngoài nền tảng |
| Giá trị đơn và hiệu quả HTX | GMV định nghĩa theo tiền hàng đã xác nhận hoặc đã giao (chọn một, ghi rõ); lãi đóng góp sau biến phí | Không cộng phí ship hay voucher sai định nghĩa; không lấy tổng đơn gửi làm doanh thu |

**Thứ tự làm:** (1) đo tác vụ tìm nguồn gốc và tìm điều kiện giao trước; (2) phỏng vấn HTX và CSKH về 3 vụ thực tế đã ẩn danh: hết tồn, khiếu nại và đổi hồ sơ; (3) lập một đơn mock kèm case hoàn lô; (4) chỉ sau đó quyết định RFQ, tracking/đối soát tự động. Nếu không xác định được bên chịu trách nhiệm kiểm lô và trả lời khiếu nại, chưa mở bán thật.
