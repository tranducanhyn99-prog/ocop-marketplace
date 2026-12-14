# Nghiệp vụ hiện trạng: từ nguồn cung tới hậu mãi

Đây là **As-is tổng hợp từ mẫu**, không phải sơ đồ nội bộ của một sàn. Các bước có thực chứng kèm mã nguồn từ [06](06-nguon-va-bang-chung.md); các bước suy ra để lấp khoảng trống được gắn **I**. Xem quy tắc và mô hình đề xuất tại [03](03-quy-tac-du-lieu-va-ngoai-le.md).

## 1. Tác nhân, trách nhiệm và điểm giao việc

| Tác nhân | Quyết định/việc chịu trách nhiệm | Đầu ra chuyển giao |
|---|---|---|
| HTX/cơ sở sản xuất/chủ thể OCOP | Sản xuất, hồ sơ và truy xuất; phát hành thông tin lô thuộc thẩm quyền của mình | Danh mục, bằng chứng, thông tin lô và quy cách |
| Người bán/phân phối | Khai đúng vai trò, xuất xứ và quy cách; xác nhận tồn, soạn hàng, xử lý phần việc theo hợp đồng | Gian hàng, giá, xác nhận đơn, phiếu xuất, bằng chứng đóng gói |
| Ban vận hành sàn | Xét hồ sơ/gian hàng, duyệt nội dung, quản lý ngoại lệ và phân công hỗ trợ | Kết quả duyệt, lý do, quyết định gỡ hoặc chuyển cấp |
| Cơ quan có thẩm quyền xác nhận OCOP | Đánh giá, phân hạng, công nhận hoặc thu hồi theo quy định | Quyết định/giấy chứng nhận, phạm vi và hiệu lực |
| Khách mua lẻ | Chọn hàng, xác nhận giá và điều kiện, nhận hàng, cung cấp phản ánh | Đơn/yêu cầu, thông tin nhận, xác nhận hoặc yêu cầu hậu mãi |
| Khách tổ chức/đại lý (I) | Đưa yêu cầu số lượng, lịch giao, mẫu/hóa đơn, xác nhận báo giá | RFQ, xác nhận báo giá, hợp đồng/PO ngoài MVP |
| Kho/điểm tập kết và bên vận chuyển | Soạn, ký bàn giao; giao, cập nhật quét kiện, thu hộ nếu có | Mã kiện, vận đơn, sự kiện giao, báo cáo thu hộ |
| Đối tác thanh toán và kế toán (I) | Đối tác xử lý tiền; kế toán rà giao dịch/khấu trừ/hoàn và kỳ trả | Mã giao dịch, báo cáo, sổ đối soát, hồ sơ ngoại lệ |

Chủ thể OCOP và tài khoản người bán **có thể khác nhau**. Một HTX bán trực tiếp hoặc thông qua đại lý có nguồn hàng hợp lệ; không chuyển quyền sử dụng nhãn/chứng nhận chỉ vì đổi người bán. Ban sàn xác minh bằng chứng để hiển thị; cơ quan có thẩm quyền mới cấp công nhận.

## 2. NV01 — Tiếp nhận và kích hoạt gian hàng

- **Kích hoạt:** người sản xuất/đại lý muốn tham gia. **Đầu vào:** loại chủ thể, định danh kinh doanh, người đại diện được ủy quyền, thông tin đối chiếu, điểm lấy hàng và danh mục dự kiến. Tài liệu xác minh đánh dấu mật; người mua chỉ thấy trường công khai.
- **As-is (C):** Bưu điện có bước liên hệ và hợp đồng; ECDN nhận hồ sơ, thông báo kết quả, cấp/kích hoạt tài khoản; Grab mô tả tập huấn trực tiếp cho tiểu thương; S-OCOP mô tả tiếp nhận hồ sơ và đánh giá sơ bộ. [BD3, DN4–DN5, GR1, SO3]
- **Bàn giao:** người nộp → người duyệt kiểm tra đủ/đúng và xác minh quyền đại diện → bổ sung hoặc duyệt/từ chối có lý do → cấp quyền người bán → đào tạo cách nhập SKU, quy cách, xác nhận đơn và xử lý chất lượng.
- **Ngoại lệ (I):** pháp nhân trùng nhưng hai cơ sở, người đại diện hết ủy quyền, tài khoản ngân hàng đổi, thiếu giấy tờ theo nhóm hàng. Không hợp nhất dựa vào tên. Thay đổi nhạy cảm cần kiểm tra lại; tạm khóa thao tác chịu rủi ro, không làm mất lịch sử đơn.
- **Kết quả kiểm chứng:** một hồ sơ có quyết định duyệt và nhật ký; giấy tờ nào đã kiểm tra; trạng thái cửa hàng chưa đồng nghĩa đủ điều kiện cho mọi sản phẩm.

## 3. NV02 — Đăng sản phẩm, kiểm duyệt và công nhận OCOP

1. Người bán khai tên thương mại, nhà sản xuất, địa phương/vùng nguyên liệu, thành phần/chất gây dị ứng nếu có, NSX/HSD theo lô, bảo quản, khối lượng, ảnh nhãn, giá và điều kiện giao/đổi. Tách các quy cách thành SKU có tồn riêng (I).
2. Nếu tuyên bố OCOP, liên kết hồ sơ có số quyết định/giấy, hạng sao, chủ thể, tên/phạm vi sản phẩm, cơ quan cấp, ngày ban hành, thời hạn và chứng cứ đối chiếu. Kiểm khớp tên, chủ thể, quy cách áp dụng, trạng thái thu hồi/hết hiệu lực; không lấy logo trong ảnh làm bằng chứng (I/PL).
3. Người duyệt phản hồi: yêu cầu sửa → duyệt phiên bản → hình ảnh/tuyên bố đã duyệt mới công khai. Bưu điện ghi rõ bước kiểm duyệt nội dung; ECDN có khâu nhập ảnh, chất lượng, giá; S-OCOP công bố một quy trình chất lượng riêng. [BD3, DN5, SO3, PL1]
4. Sửa ảnh thường và sửa xuất xứ/chứng nhận khác mức ảnh hưởng (I). Thay đổi trọng yếu mở phiên bản mới chờ duyệt. Hết hạn/thu hồi không mặc định xóa đơn cũ. Nếu vẫn đủ điều kiện bán như đặc sản thường và không có sự cố an toàn, vận hành xét gỡ mọi tuyên bố OCOP (cả ảnh/quảng cáo/search cache), duyệt lại trước khi cho bán. Trường hợp có điều khoản chuyển tiếp hoặc kéo dài hiệu lực cần bằng chứng; không tự cộng ngày gia hạn.
5. **Đầu ra:** listing phiên bản được duyệt hoặc bị chặn; chứng nhận là hồ sơ độc lập. **Điểm mù:** mẫu khảo sát chưa chứng minh điều gì về job kiểm tra tự động, dữ liệu cơ quan nhà nước/API, công nghệ truy xuất hay kiểm tra hiệu lực theo thời gian thực.

## 4. NV03 — Khám phá, giỏ, chốt đơn hoặc kết nối báo giá

**Quầy bán lẻ/sàn giao dịch (C/I):** tìm theo tên, nhóm/vùng → xem nguồn gốc, người bán, quy cách → địa chỉ/tuyến và số lượng → giữ hàng có hạn nếu hệ thống hỗ trợ → báo đủ tiền, phí, chính sách, ngày giao → khách xác nhận → mã đơn. Tài liệu Bưu điện, FoodMap, OCOP Store thể hiện các phần khác nhau của đường đi này. Giỏ có món chưa phải đã giữ tồn; hiển thị nút thanh toán không chứng minh đã thu tiền. [BD3, FM1–FM3, OS1–OS3]

**Kết nối bán (C/I):** khách gửi nhu cầu hoặc gọi người bán → người bán kiểm nguồn và báo giá/phí/thời gian → khách đồng ý → mới ghi nhận đơn nếu kênh có cơ chế xác nhận. ECDN có chứng cứ người bán còn liên hệ báo phí sau bước đặt trên hệ thống. Đề xuất RFQ riêng cho đại lý: khách khai số lượng, điểm giao, lịch giao, hóa đơn và MOQ; người bán gửi báo giá có hạn và điều kiện; khách chấp nhận đúng phiên bản; nếu hết hạn hoặc biến động giá phải báo lại. Không đếm RFQ chưa chấp nhận là doanh số. [DN2–DN5]

**Ngoại lệ cần ghi:** hết hàng sau khi vào giỏ; cân thực tế khác quy cách; tuyến không cho gửi hàng dễ hỏng; ngày nhận quà không khả thi; đổi sản phẩm thay thế phải có đồng ý, cập nhật tổng tiền và lưu dấu. Không tự đổi nhà sản xuất, chất gây dị ứng hoặc quy cách khác.

## 5. NV04 — Thanh toán, COD và đối soát

| Điểm | Sự kiện vào | Đầu ra/kiểm soát |
|---|---|---|
| Trả trước (I) | Khách xác nhận tổng tiền; sàn tạo tham chiếu thanh toán | Kết quả xác thực từ đối tác, đúng mã/tiền/đơn vị; callback trùng không thu hay chuyển trạng thái hai lần. Không lấy ảnh biên lai làm xác nhận. |
| COD (C/I) | Đơn đủ điều kiện COD, giao đơn vị có thu hộ | Đã giao và đã thu là sự kiện tách; chỉ xác nhận đối soát khi số thu và chứng từ khớp. COD Bưu điện là mô tả trong quy chế; OCOP Store cũng có COD, FoodMap có hướng dẫn thanh toán khác. [BD3, FM2, OS3] |
| Đối soát (I) | Đơn/kiện, báo cáo đối tác, giao dịch, điều chỉnh hoàn, biểu phí theo hợp đồng | Dòng khớp/chờ/sai lệch; báo cáo kỳ; khoản phải trả theo người bán. Mức phí, tài trợ, thuế và kỳ trả là dữ liệu chính sách, không phỏng đoán từ website. |
| Hủy/hoàn (I) | Quyết định hủy hoặc yêu cầu hoàn được duyệt | Chờ gửi đối tác → thành công/thất bại; giữ mã liên kết giao dịch gốc; xử lý người nhận tiền cho COD khác từ trả trước. |

**Ca trọng yếu:** chuyển tiền đến sau khi đơn hết hạn giữ tồn; ghi nhận tiền, chặn xuất, kiểm lại hàng và hỏi phương án hoặc hoàn theo chính sách. Không tự động tạo đơn mới. Nếu chưa có sổ đối soát, đừng suy từ trạng thái “Hoàn thành” trên phía mua ra nhà bán đã nhận tiền.

## 6. NV05 — Lô, kho, đóng gói và giao nhận

- **Nhập/giữ (I):** nhận theo SKU/lô/kho, kiểm số lượng, HSD và bao bì; giữ đúng một lượng khả dụng; xuất lô hết hạn trước trong nhóm đủ thời gian sử dụng khi dự kiến nhận (FEFO). Cách ly lô lỗi; không cấp cho đơn mới và rà đơn đang giữ.
- **Soạn (I):** đối chiếu SKU–lô–số lượng với phiếu; nếu tách kiện, phân bổ dòng hàng và số lượng theo kiện, theo dõi từng kiện. Đóng gói khác nhau cho chai thủy tinh, đồ tươi hoặc quà; cân/đo lại trước gửi. Chỉ hứa điều kiện bảo quản có năng lực thực hiện; ghi bằng chứng bàn giao.
- **Giao (C/I):** nhà bán → đơn vị vận chuyển/điểm tập kết → khách. Bưu điện mô tả nhận từ nhà cung cấp và giao; Grab mô tả giao qua hệ sinh thái trong ứng dụng; FoodMap công bố giao nhận từng nhóm/địa bàn. [BD3, GR1–GR4, FM3] Không đủ chứng cứ về API, cảm biến nhiệt, mạng lạnh hay quy trình nội bộ từng sàn.
- **Ngoại lệ (I):** không gọi được → giao lại theo giới hạn → hoàn kiện; thiếu kiện → chờ kiện còn lại hoặc tra soát; thất lạc/gián đoạn bảo quản → cách ly và thực hiện bồi hoàn theo trách nhiệm. Hàng hoàn không mặc định nhập lại tồn khả dụng, nhất là hàng thực phẩm đã rời chuỗi bảo quản.

## 7. NV06 — Khiếu nại, đổi/trả và sự cố theo lô

**Khiếu nại (C/I):** khách nêu lý do và mã đơn/dòng/kiện → hệ thống cấp mã hồ sơ, xác định điều kiện theo phiên bản chính sách tại lúc mua → CSKH lấy bằng chứng ảnh, biên bản, dữ liệu vận đơn, lô, phản hồi bên bán → giải pháp (giao bù, đổi, hoàn một phần/toàn phần, bác có lý do hoặc chuyển cấp) → theo dõi tới lúc tiền/chứng từ thực sự khớp. Nếu khiếu nại liên quan an toàn, ưu tiên đánh giá sự cố; không chặn chỉ vì thiếu ảnh. Bưu điện, ECDN, FoodMap, OCOP Store và S-OCOP cung cấp các điểm tham chiếu cho từng khâu. [BD3, DN6, FM4, OS5, SO2]

**Thu hồi (I/PL):** có tố cáo/tín hiệu → QA xác minh và quyết định khóa lô tạm thời, phân biệt thu hồi an toàn với gỡ nhãn OCOP → xác định các SKU/listing, tồn và đơn theo lô → thông báo người mua bị ảnh hưởng theo chính sách, xử lý thu lại/hoàn theo điều kiện → ghi nhật ký và điều kiện mở lại. Thiếu mapping lô–đơn phải báo rõ phạm vi chưa xác định và mở rộng khoanh vùng; không khẳng định đã gọi đủ khách. S-OCOP công bố vai trò/quyền trong hàng thuộc diện thu hồi; cách thiết kế không phải mô tả phần mềm của họ. [SO2, PL1, PL4]

## 8. Sơ đồ tổng hợp các điểm ra quyết định

```mermaid
flowchart TD
 A["HTX/người bán nộp hồ sơ"] --> B{"Duyệt chủ thể và nội dung?"}
 B -->|Thiếu| A
 B -->|Đạt| C["Danh mục: đặc sản hoặc OCOP xác minh"]
 C --> D{"Cơ chế giao dịch?"}
 D -->|Kết nối| E["Gửi nhu cầu / báo giá có hạn"]
 E -->|Khách chấp nhận| F["Chốt điều kiện"]
 D -->|Mua trên sàn| F
 F --> G{"Có hàng và tuyến hợp lệ?"}
 G -->|Không| H["Báo lại hoặc hủy; nhả giữ hàng"]
 G -->|Có| I["Xác nhận đơn và phương thức tiền"]
 I --> J["Cấp lô, đóng kiện, bàn giao"]
 J --> K{"Giao thành công?"}
 K -->|Không| L["Giao lại / hoàn / tra soát"]
 K -->|Có| M["Hậu mãi và đối soát độc lập"]
 L --> M
 M --> N["Đóng hồ sơ khi đủ bằng chứng"]
```

Mấu chốt: một “lần mua” có thể qua nhiều thực thể với nhiều chủ sở hữu. Cần hỏi ai có thể sửa gì, ở mốc nào, và ai nhận trách nhiệm khi bước tiếp theo thất bại.
