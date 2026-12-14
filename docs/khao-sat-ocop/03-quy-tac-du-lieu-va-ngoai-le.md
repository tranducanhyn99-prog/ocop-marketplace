# Đặc tả nghiệp vụ tham chiếu: quy tắc, trạng thái và ngoại lệ

**ĐX**: thiết kế nghiệp vụ cho đồ án; không gán các bảng này cho một sàn thật. Các điểm **PL** dẫn tới nguồn pháp lý trong [06](06-nguon-va-bang-chung.md). Mỗi quyết định liên quan tiền, tồn, OCOP hay khóa lô cần ghi sự kiện và người quyết định.

## 1. Khái niệm và dữ liệu tối thiểu

| Đối tượng | Khóa/liên kết | Trường nghiệp vụ chính |
|---|---|---|
| Chủ thể sản xuất | producer_id | Tên pháp lý, vai trò, nơi SX, xác minh, địa bàn phiên bản; tách nơi sản xuất khỏi nơi giao |
| Người bán/gian | seller_id → producer_id khi phù hợp | Chủ sở hữu, loại người bán, giấy ủy quyền/nguồn cung nếu cần, trạng thái; gian không nhận dữ liệu người mua của gian khác |
| Sản phẩm | product_id → producer_id | Tên chuẩn, nhóm, công thức/quy cách thuộc hồ sơ, thành phần, nguồn gốc, hướng dẫn bảo quản |
| Hồ sơ OCOP | credential_id → product_id và chủ thể, phạm vi cụ thể | Số, cơ quan, sao, ngày quyết định, hiệu lực gốc/hợp lệ, cơ sở kéo dài nếu có, ngày xác minh, chứng cứ, nhật ký thu hồi; không lưu giấy nhạy cảm công khai |
| SKU | sku_id → product_id | Đơn vị bán (chai/gói/kg), dung tích/cân nặng, barcode nếu có, điều kiện bảo quản, thông tin nhãn |
| Listing | listing_id + version → seller_id, sku_id | Giá, hình ảnh, nội dung công khai, giao, trạng thái kiểm duyệt; phiên bản không đè dữ liệu đơn đã chốt |
| Lô và kho | lot_id + warehouse_id + sku_id | Mã lô nhà sản xuất, NSX/HSD, số lượng, điều kiện bảo quản, cách ly; tránh coi mã lô trùng giữa hai nhà sản xuất là cùng lô |
| Checkout/đơn và dòng | order_id, order_line_id, listing_version | Người mua, snapshot tên/quy cách/giá/giảm/phí/chính sách, người bán, số lượng và lịch sự kiện; ánh xạ tới lô khi soạn |
| Giữ tồn | reservation_id → dòng/SKU/kho | Số giữ, hết hạn, trạng thái, nguyên nhân nhả/chuyển cấp phát |
| Kiện/vận đơn | shipment_id, parcel_id, parcel_line | Nhà vận chuyển, mã ngoài, dòng/số lượng/lô trong kiện, biên bản bàn giao và lịch giao |
| Thanh toán/hoàn | payment_id, refund_id → order_id | Tiền, phương thức, tham chiếu đối tác, trạng thái và dấu thời gian; chỉ lưu tham chiếu cần dùng |
| Khiếu nại/thu hồi | case_id, recall_id, lot_id, order_line_id | Phân loại, mức, chứng cứ, chủ xử lý, quyết định, biện pháp, thông báo, thời hạn và kết thúc |
| Đối soát | settlement_batch_id + settlement_line_id | Người bán, tiền hàng, giảm do ai tài trợ, phí, hoàn, thuế/điều chỉnh nếu áp dụng, số trả, ngoại lệ, chứng từ |
| RFQ tùy chọn | request_id + quote_version | Bên mua/bán, MOQ, số lượng, quy cách, giá tới hạn, điều kiện giao, ngày hết hạn, bản đã chấp nhận |
| Nhật ký | event_id, actor_id, timestamp, before/after | Lý do và nguồn sự kiện; ẩn dữ liệu cá nhân không cần thiết, giữ mã tham chiếu hỗ trợ tra soát |

**Ba mã dễ nhầm:** EAN/GTIN (nếu dùng) nhận diện SKU, QR truy xuất mở hồ sơ lô/nguồn gốc, QR thanh toán tạo tham chiếu giao dịch theo đơn. QR không tự xác thực chất lượng, không dùng QR lô để hạch toán đơn. Một SKU có nhiều lô; quét mã trên chai không nên hiện dữ liệu cá nhân của đơn.

## 2. Quy tắc quan trọng (business rules)

| ID | Quy tắc/điều kiện | Nếu không đạt hoặc có ngoại lệ |
|---|---|---|
| BR01 | Người bán đã duyệt chỉ được tạo/chỉnh gian thuộc phạm vi tài khoản; chỉnh hồ sơ nhạy cảm có tái duyệt | Cấm công khai hoặc thay đổi chi trả; đưa vào hàng chờ, không xóa lịch sử |
| BR02 | Badge “OCOP x sao” chỉ khi có căn cứ khớp sản phẩm, chủ thể và phạm vi SKU, còn hiệu lực/được công nhận với căn cứ cụ thể | Che badge và lọc khỏi danh mục OCOP; rà ảnh/copy; sản phẩm thường có thể quay lại sau duyệt nếu đủ điều kiện |
| BR03 | Hồ sơ không khớp hoặc có dấu hiệu giả không tự động được duyệt. 36 tháng là chuẩn của QĐ 26; áp dụng hồ sơ cũ theo Điều 12, không tự gia hạn hàng loạt | Ghi chứng cứ, phân quyền xác nhận ngoại lệ, nhận lịch sử quyết định. Thu hồi xử lý riêng [PL1] |
| BR04 | Không cam kết tồn vượt khả dụng. Khả dụng = tồn tốt tại kho − giữ có hiệu lực − số đã cấp chưa xuất; không trừ hai lần khi chuyển giữ sang cấp phát | Nếu hụt: báo lại và huỷ/đổi có đồng ý; hành động giữ/nhả lặp không sinh số âm |
| BR05 | Sàn thử nghiệm chốt theo SKU đóng gói; hàng cân biến động chỉ mở sau khi có dung sai, giá điều chỉnh và đồng ý | Không đổi số tiền sau duyệt mà không tái xác nhận |
| BR06 | Kiểm tuyến, nhiệt độ/bảo quản và HSD dự kiến tại nhận trước khi chốt; ưu tiên FEFO trong các lô đủ chuẩn | Cấm checkout với tuyến sai; ngay khi thiếu lô phù hợp phải báo phương án |
| BR07 | Snapshot trước khi đặt: SKU, giá, số lượng, tiền giảm, nguồn tài trợ, phí giao, điều khoản đổi trả và hóa đơn nếu có | Voucher/giá/tồn thay đổi → trả tổng mới cho khách xác nhận |
| BR08 | Xác minh thanh toán từ đối tác/cán bộ có thẩm quyền; khóa trùng theo tham chiếu, số tiền và giao dịch | Sai tiền/đến muộn/trùng → tra soát; không xác nhận đơn hay xuất kho chỉ từ ảnh |
| BR09 | Ba việc độc lập: giao kiện, thu tiền, chuyển trả người bán. Một đơn tách kiện chỉ “giao đủ” khi đủ dòng hợp lệ | Giao thiếu có hồ sơ kiện; COD không bằng đối soát |
| BR10 | Hủy trước/sau bàn giao có luồng riêng; online đã thu phải có quyết định hoàn; COD chưa thu không tạo hoàn tiền vô nghĩa | Sau bàn giao: dừng giao/hoàn kiện theo khả năng; trả tiền theo kết quả thật |
| BR11 | Hoàn theo dòng/kiện với trần số đã thu trừ hoàn đã xác nhận và khoản đang xử lý; phí và voucher phân bổ theo chính sách snapshot | Trùng yêu cầu thì trả về hồ sơ cũ; không chi hai lần |
| BR12 | Không đưa hàng hoàn/cách ly về tồn trước kiểm tra; lô nghi ngờ an toàn khóa cấp phát | Rà các đơn đã giao theo lô; ghi thông báo, không xóa chứng từ |
| BR13 | Khiếu nại mở theo mã đơn/dòng; cần kênh khi thiếu ảnh. Có lịch chuyển cấp và bằng chứng; quyết định ghi lý do | Hồ sơ tranh chấp chưa có kết quả không được coi là đã xử lý cuối |
| BR14 | Tối thiểu hóa thông tin nhận hàng, che trong màn quản trị, phân vai; không lưu thẻ/OTP. Xác định lưu/xóa và xử lý yêu cầu dữ liệu | Dùng dữ liệu giả lập cho đồ án; tham chiếu PL3, PL4 khi triển khai thực |
| BR15 | Báo giá không phải đơn, chỉ phiên bản chưa hết hạn và được chấp nhận mới có thể chuyển đổi | Số lượng/giá đổi phải tạo phiên bản; không tính GMV nếu chưa có giao dịch xác định |

## 3. Trạng thái theo thực thể, không gộp về một cột

| Thực thể | Luồng chính | Nhánh, trách nhiệm |
|---|---|---|
| Hồ sơ gian | Nháp → Nộp → Đang duyệt → Duyệt → Hoạt động | Yêu cầu bổ sung → nộp lại; từ chối có lý do; đình chỉ và phục hồi sau tái duyệt |
| Listing | Nháp → Chờ duyệt → Công khai phiên bản n | Ẩn/hết hàng/tạm khóa là lý do khác nhau; sửa trọng yếu chờ duyệt phiên bản n+1 |
| Chứng nhận | Chưa xác minh → Đã kiểm còn hiệu lực | Hết hiệu lực / thu hồi / cần đối chiếu; dữ kiện lịch sử giữ độc lập |
| Đơn | Tạo → Chờ xác nhận/tiền → Xác nhận → Đang thực hiện → Giao đủ → Hoàn tất | Hết hạn / hủy / xử lý ngoại lệ; “Hoàn tất” không tự khóa quyền khiếu nại theo chính sách/pháp luật |
| Kiện | Chờ soạn → Đóng gói → Bàn giao → Đang giao → Đã giao | Giao thất bại → giao lại hoặc hoàn; mất/hỏng cần tra soát |
| Tiền | Chờ thu → Đã thu xác thực (hoặc COD đã thu theo bằng chứng) | Không thành công/hết hạn; hoàn là thực thể riêng: yêu cầu → duyệt → đang hoàn → đã hoàn/lỗi |
| Đối soát | Chờ dữ liệu → Khớp/Sai lệch → Đủ điều kiện kỳ → Đã chi | Treo khi tranh chấp; điều chỉnh kỳ sau có tham chiếu, không xóa dòng gốc |
| Khiếu nại | Mới → Thu chứng cứ → Đang xử lý → Quyết định → Thực thi → Đóng | Chuyển cấp/mở lại có lý do; hoàn chưa thành công thì hành động chưa hoàn tất |
| Thu hồi | Tín hiệu → Cách ly → Xác minh → Thông báo/xử lý → Đóng | Được giải tỏa khi có người có thẩm quyền xác nhận; giữ lịch sử |
| RFQ | Mới → Đã báo giá → Đã đồng ý → Chuyển đơn | Hết hạn/từ chối/thay phiên bản; không đổi cùng một phiên bản sau khi chấp nhận |

Ghi đơn mới và giữ hàng phải không bán vượt tồn dưới ghi đồng thời; sự kiện ngoài có thể gửi lặp, đến sai thứ tự hoặc tới sau khi khách hủy. Lưu dấu vết, chỉ chuyển trạng thái hợp lệ và có hàng chờ xử lý tay.

## 4. Tình huống mẫu về tiền và lô (giả định, không phải phí thị trường)

Khách đặt **2 chai nước mắm 500 ml × 85.000₫**, giảm do người bán tài trợ **10.000₫**, phí giao **25.000₫**: khách trả **185.000₫**. Hệ thống lưu hàng sau giảm 160.000₫, phí giao 25.000₫, và QR thanh toán theo mã đơn. Mỗi chai có phân bổ giảm 5.000₫. Nếu một chai sai hàng và chính sách giữ nguyên phí giao, hoàn **80.000₫** (không tự tính hoàn 85.000₫ hay hoàn lại ship). Lũy kế khách còn trả **105.000₫**. Nếu phí sàn người bán chịu giả định 8.000₫, không phải trả cước cho nhà bán và chưa tính thuế, **phải trả nhà bán 72.000₫** cho dòng còn lại; cước đi sổ riêng. Biến phí, công thức làm tròn và tài trợ thực tế theo hợp đồng, không suy từ ví dụ.

Cả hai chai được ghi lô L26-08 lúc soạn, nếu có tín hiệu L26-08, truy ra đúng đơn và số lượng: trong kho → cách ly; đã giữ → thay lô hợp lệ có kiểm soát; đang vận chuyển → tra vận đơn; đã giao → liên hệ theo chính sách. QR truy xuất chỉ hiện hồ sơ lô phù hợp công khai. Nếu hai lô cùng chung SKU thì không khóa hàng mọi lô một cách vô điều kiện; khi mapping thiếu hoặc sự cố lan rộng, đội chất lượng quyết định mở rộng.

## 5. Ranh giới pháp lý khi triển khai thật

- [PL1] là căn cứ phân hạng/hiệu lực, không phải giấy phép an toàn cho từng lô. Kiểm Điều 11–12 và quyết định thực tế, nhất là hồ sơ cũ/kéo dài; không “gia hạn” chỉ từ ảnh chụp nộp hồ sơ.
- [PL2] Luật TMĐT và NĐ hướng dẫn có hiệu lực 01/07/2026. Phải xác định mô hình (bán trực tiếp, nền tảng trung gian, tính năng liên quan) và kiểm nghĩa vụ áp dụng về định danh, quản lý hàng hóa, công khai, kiểm duyệt, khiếu nại, thông tin/chứng từ.
- [PL3–PL5] rà dữ liệu cá nhân, người tiêu dùng, nghĩa vụ thuế theo mô hình/loại chủ thể và thời điểm. Không áp đương nhiên các mức thuế hay bắt quy trình giống nhau cho HTX, hộ, cá nhân và doanh nghiệp. Hồ sơ thực phẩm/nhãn hàng, hóa đơn, thanh toán và logistics cần rà chuyên ngành riêng trước vận hành.
- Không xây ví hay tự giữ tiền người bán trong MVP. Tiền thật chỉ tích hợp theo hợp đồng/đối tác phù hợp sau xác định nghĩa vụ; demo dùng sandbox/mock.
