# Phạm vi MVP của OCOP Marketplace

Miền Việt kết nối người mua sản phẩm địa phương và sản phẩm OCOP với các đơn vị trực tiếp sản xuất, trong đó hợp tác xã (HTX) là nhóm trọng tâm.

[Đặc tả P0 trên GitHub · Issue #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1) tập hợp các câu chuyện người dùng, quyết định triển khai và tiêu chí nghiệm thu.

## Tài khoản và phân quyền

### Đăng ký, đăng nhập và đặt hàng

Trong P0, khách chưa đăng nhập có thể khám phá sản phẩm, xem gian hàng, quét mã QR truy xuất và thêm hàng vào giỏ. Khi đặt hàng, khách phải đăng nhập. Ở lần đặt hàng đầu tiên, sàn xác minh số điện thoại bằng mã dùng một lần (OTP) mô phỏng.

Người dùng có thể đăng nhập bằng Google hoặc bằng email và mật khẩu. Người đăng ký bằng mật khẩu phải xác minh email. P0 hỗ trợ đổi mật khẩu, đặt lại mật khẩu khi quên và đăng xuất khỏi tất cả thiết bị. Người mua có thể lưu nhiều địa chỉ nhận hàng, phân loại nhà riêng, văn phòng hoặc địa chỉ khác và chọn một địa chỉ mặc định.

Trong P1, sàn bổ sung đăng nhập bằng số điện thoại và OTP, đăng nhập bằng Zalo, lịch sử đăng nhập và quản lý phiên trên từng thiết bị.

### Vai trò và phạm vi quyền

P0 áp dụng phân quyền theo vai trò (RBAC) kết hợp với phạm vi của từng gian hàng và HTX. Một tài khoản có thể đảm nhiệm nhiều vai trò và chuyển giữa các vai trò đã được cấp. Ví dụ, một người có thể mua hàng, quản lý gian hàng riêng và tham gia HTX với tư cách người sản xuất.

| Vai trò | Trách nhiệm và phạm vi |
| --- | --- |
| Guest · Khách truy cập | Xem sản phẩm, gian hàng, thông tin truy xuất công khai và thêm hàng vào giỏ. |
| Customer · Người mua | Đặt hàng, quản lý đơn và địa chỉ của mình, đánh giá, khiếu nại. |
| Producer · Người sản xuất | Quản lý hồ sơ sản xuất, nhật ký và liên kết của mình với HTX. |
| Seller · Chủ gian hàng | Quản lý hoạt động kinh doanh, doanh thu và nhân viên của gian hàng mình. |
| Cooperative Manager · Quản lý HTX | Quản lý hồ sơ HTX, thành viên và sản phẩm liên kết trong HTX được giao. |
| Warehouse Staff · Nhân viên kho | Nhập, điều chỉnh tồn, quản lý lô và chuẩn bị hàng trong kho được phân quyền. |
| Order Staff · Nhân viên xử lý đơn | Xác nhận và xử lý đơn của gian hàng được giao. |
| Moderator · Kiểm duyệt viên | Kiểm tra và xét duyệt hồ sơ gian hàng, sản phẩm và chứng nhận OCOP. |
| Support Staff · Nhân viên CSKH | Hỗ trợ khách hàng, tiếp nhận và xử lý khiếu nại, tranh chấp. |
| Finance Staff · Nhân viên tài chính | Đối soát, xử lý hoa hồng và hoàn tiền trong phạm vi được giao. |
| Admin · Quản trị viên | Quản trị hoạt động toàn sàn và phân xử các vụ việc được chuyển cấp. |
| Super Admin · Quản trị viên hệ thống | Quản lý quyền quản trị và cấu hình hệ thống. |

Chủ gian hàng gửi lời mời và cấp quyền cho nhân viên kho hoặc nhân viên xử lý đơn. Trong P0, mỗi nhân viên chỉ làm việc cho một gian hàng. Trong P1, nhân viên có thể làm việc cho nhiều gian hàng với quyền độc lập ở từng nơi. Giới hạn này áp dụng cho vai trò nhân viên.

Chỉ chủ gian hàng và người được cấp quyền tài chính tương ứng mới được xem doanh thu của gian hàng. Sàn lưu nhật ký các thao tác quan trọng gồm thay đổi giá, điều chỉnh tồn kho, duyệt hồ sơ, thay đổi quyền và hoàn tiền. Mỗi bản ghi cho biết người thực hiện, vai trò, thời điểm, đối tượng, dữ liệu trước và sau thay đổi, lý do và kết quả thao tác.

## Đối tượng được bán hàng

Sàn tiếp nhận bốn nhóm người bán gồm HTX, hộ kinh doanh, cơ sở sản xuất và doanh nghiệp. Mỗi người bán có gian hàng riêng. Kiểm duyệt viên xét hồ sơ trước khi gian hàng hoạt động. Quản trị viên phân xử khi người bán yêu cầu xem xét lại quyết định từ chối.

Người bán được đăng sản phẩm do mình trực tiếp sản xuất. HTX còn được đứng tên bán sản phẩm do thành viên của mình sản xuất khi đáp ứng đủ ba điều kiện sau.

- Chứng minh được nguồn gốc sản phẩm và xác định được thành viên trực tiếp sản xuất.
- Chứng minh được người sản xuất là thành viên của HTX đứng tên bán.
- Chịu trách nhiệm về chất lượng sản phẩm bán qua gian hàng của HTX.

Đại lý và nhà phân phối nằm ngoài phạm vi bán hàng, kể cả khi có giấy ủy quyền. Mục tiêu là hạn chế tình trạng nhiều bên trung gian cùng niêm yết một sản phẩm của một nhà sản xuất với các mức giá khác nhau.

### Đăng ký và xác minh người bán

Từ tài khoản cá nhân, người dùng chọn “Đăng ký bán hàng”, khai báo loại chủ thể và nộp hồ sơ theo mẫu tương ứng. Trong P0, mỗi chủ thể được mở một gian hàng chính thức và sử dụng hồ sơ giả lập cho bản demo. P1 có thể mở rộng sang quản lý chi nhánh.

| Phạm vi | Thông tin hồ sơ |
| --- | --- |
| Cả bốn loại chủ thể | Tên chủ thể, người đại diện, thông tin đăng ký hoạt động phù hợp với loại chủ thể, địa chỉ sản xuất, hình ảnh cơ sở, hồ sơ nguồn gốc sản phẩm và thông tin nhận thanh toán. |
| Riêng HTX | Danh sách thành viên liên kết. |
| Sản phẩm có công nhận OCOP | Hồ sơ chứng nhận tương ứng với sản phẩm và chủ thể đứng tên. |

Kiểm duyệt viên kiểm tra hồ sơ đã nộp và yêu cầu bổ sung nếu thiếu thông tin. Người bán có thể nộp lại để xét duyệt. Khi hồ sơ được duyệt, sàn kích hoạt gian hàng. Nếu từ chối, sàn trả lý do cụ thể. Người mua chỉ xem được thông tin công khai của gian hàng.

Sau khi được duyệt, người bán có thể sửa thông tin thông thường. Khi thay đổi thông tin pháp nhân, người đại diện, nơi sản xuất hoặc tài khoản nhận tiền, sàn đưa phần thay đổi vào quy trình xét duyệt lại.

### Quản trị và giới thiệu HTX

Trang công khai của HTX giới thiệu câu chuyện, hình ảnh, địa phương, vùng nguyên liệu, sản phẩm, chứng nhận đã xác minh và thông tin liên hệ công khai.

Thành viên có tài khoản với vai trò người sản xuất có thể liên kết với HTX và đăng ký sản phẩm bán qua HTX ngay cả khi chưa mở gian hàng riêng. Quản lý HTX có thể nhập hộ bản nháp hồ sơ, thông tin sản phẩm và nhật ký sản xuất. Thành viên phải xác nhận nội dung trước khi HTX sử dụng chính thức. Sàn vẫn thực hiện các bước kiểm duyệt tương ứng.

Trong P0, HTX theo dõi sản lượng cung ứng, số lượng bán và doanh thu theo từng thành viên dựa trên dữ liệu lô hàng và số lượng thực xuất của từng dòng đơn. Quyền xem doanh thu tuân theo phạm vi tài chính của gian hàng HTX. Trong P1, HTX phân chia doanh thu và quản lý công nợ theo thỏa thuận hợp tác với từng thành viên.

### Xác nhận tư cách thành viên trên sàn

HTX có thể gửi lời mời hoặc thành viên có thể gửi yêu cầu liên kết với HTX. Trong thời gian chờ phản hồi, liên kết ở trạng thái chờ xác nhận. Sàn chỉ kích hoạt liên kết khi hai bên đã đồng ý và đáp ứng các điều kiện về địa phương và số lượng liên kết.

HTX quản lý danh sách thành viên và các sản phẩm từng thành viên đăng ký bán qua HTX. Sàn lưu lịch sử tham gia và rời HTX để quản trị viên có thể đối chiếu hồ sơ, giải quyết tranh chấp.

### Điều kiện liên kết HTX theo địa phương

Ở cả hai giai đoạn, mỗi người sản xuất chỉ được có một liên kết thành viên HTX còn hiệu lực trên sàn tại một thời điểm. Khi chuyển HTX, người sản xuất phải hoàn tất việc chấm dứt liên kết thành viên cũ trước khi liên kết mới có hiệu lực.

- **P0** — HTX và nơi sản xuất thực tế của thành viên phải thuộc cùng tỉnh hoặc thành phố trực thuộc trung ương.
- **P1** — Sàn cho phép liên kết qua địa giới cấp tỉnh khi nơi sản xuất của thành viên thuộc vùng nguyên liệu đã xác minh của HTX.

Người bán có thể nhận đơn từ khách hàng trên toàn quốc nếu sản phẩm và địa chỉ nhận hàng đáp ứng điều kiện vận chuyển.

### Đăng ký từng sản phẩm bán qua HTX

Sau khi xác nhận tư cách thành viên, HTX hoặc thành viên đều có thể đề xuất liên kết từng sản phẩm. Sàn ghi nhận sản phẩm đã đăng ký bán qua HTX khi bên nhận đề xuất đồng ý. Đề xuất đang chờ phản hồi hoặc đã bị từ chối không hạn chế quyền bán riêng của thành viên.

Ví dụ, hộ A sản xuất cà phê, mật ong và hạt điều. Nếu hai bên chỉ xác nhận liên kết cà phê, hộ A vẫn có thể bán mật ong và hạt điều trên gian hàng riêng.

### Rút sản phẩm khỏi gian hàng HTX

Trong P0, thành viên có thể đề nghị rút từng sản phẩm. HTX và thành viên phải cùng đồng ý chấm dứt liên kết và thống nhất cách xử lý hàng tồn cùng các đơn đang thực hiện. Khi hai bên còn đang trao đổi, liên kết vẫn có hiệu lực.

Trong P1, hai bên lập biên bản xác nhận phương án xử lý hàng tồn và đơn đang thực hiện. Quy trình bổ sung thời gian chuyển tiếp từ 7 đến 30 ngày theo thỏa thuận và cơ chế chuyển tranh chấp cho quản trị viên giải quyết.

Ở cả hai giai đoạn, sàn lưu lịch sử liên kết từng sản phẩm để truy xuất nguồn gốc và xử lý khiếu nại sau khi liên kết kết thúc.

### Gian hàng riêng của thành viên HTX

Thành viên HTX đáp ứng điều kiện người bán được mở gian hàng riêng sau khi sàn xét duyệt. Thành viên được bán riêng sản phẩm do mình trực tiếp sản xuất khi sản phẩm đó không có liên kết còn hiệu lực với HTX. Quy định này nhằm hạn chế việc HTX và thành viên cùng niêm yết một sản phẩm với hai mức giá khác nhau.

### Xác định sản phẩm trùng giữa thành viên và HTX

Khi thành viên đăng bán trên gian hàng riêng, sàn đối chiếu với các sản phẩm do chính thành viên đó sản xuất và đang có liên kết còn hiệu lực với HTX. Việc chỉ thay đổi khối lượng, bao bì hoặc thương hiệu vẫn được tính là bán trùng. Thành viên có thể đăng bán riêng nếu khác giống nguyên liệu hoặc nếu thay đổi thành phần hay phương pháp chế biến tạo ra sản phẩm mới.

Ví dụ, hộ A đã đăng ký bán cà phê Robusta rang nguyên hạt gói 500 g qua HTX.

| Hàng hộ A muốn bán riêng | Kết quả đối chiếu |
| --- | --- |
| Cùng cà phê Robusta rang nguyên hạt, đổi sang hộp 250 g mang thương hiệu riêng | Trùng sản phẩm, không được đăng bán riêng |
| Cà phê Arabica rang nguyên hạt | Khác giống, được đăng bán riêng nếu không có liên kết còn hiệu lực với HTX |
| Cà phê hòa tan chế biến từ Robusta | Quá trình chế biến tạo ra sản phẩm mới, được đăng bán riêng nếu không có liên kết còn hiệu lực với HTX |

## Phân loại và tìm kiếm sản phẩm

Trong P0, sàn kiểm duyệt nguồn gốc của mọi sản phẩm địa phương. Sản phẩm đủ điều kiện bán có thể xuất hiện trong danh mục dù chưa có công nhận OCOP.

Người mua có thể lọc theo địa phương và hạng sao OCOP. Sàn chỉ hiển thị huy hiệu, hạng sao và thời hạn chứng nhận khi đã xác minh hồ sơ còn hiệu lực, khớp với sản phẩm và chủ thể đứng tên. Chỉ những sản phẩm này mới xuất hiện trong kết quả lọc theo hạng sao.

Ví dụ, một HTX bán cà phê và mật ong có cùng nguồn gốc địa phương. Nếu chỉ mật ong có hồ sơ OCOP 4 sao đã xác minh, bộ lọc địa phương hiển thị cả hai sản phẩm. Khi người mua chọn thêm 4 sao, kết quả chỉ còn mật ong.

Trong P1, người mua có thể khám phá đặc sản trên bản đồ tương tác và lọc thêm theo chủ thể sản xuất, thời hạn chứng nhận. Người bán và quản trị viên theo dõi tiến độ hoàn thiện hồ sơ OCOP trong khu vực quản lý nội bộ. Trong thời gian chờ xác minh, người mua vẫn thấy sản phẩm đủ điều kiện bán dưới dạng sản phẩm địa phương.

### Danh mục, biến thể và mùa vụ (71–75)

Trong P0, sàn có cây danh mục tối đa ba cấp. Quản trị viên thêm, sửa, sắp xếp và ẩn danh mục. Người bán chọn một danh mục chính cho mỗi sản phẩm, gắn nhiều thẻ phân loại và có thể đề xuất danh mục mới để quản trị viên xem xét.

| Danh mục chính | Nhóm hàng ban đầu |
| --- | --- |
| Nông sản tươi | Trái cây, rau củ quả, ngũ cốc và các loại hạt |
| Thực phẩm chế biến | Đặc sản khô, bánh kẹo truyền thống, gia vị và nước chấm, thực phẩm đóng gói |
| Đồ uống | Cà phê, trà, nước uống thảo mộc |
| Dược liệu và chăm sóc cá nhân | Dược liệu, sản phẩm chăm sóc cá nhân |
| Thủ công mỹ nghệ | Gốm sứ, mây tre đan, thổ cẩm |
| Quà tặng và sản phẩm lưu niệm | Quà tặng và sản phẩm văn hóa địa phương |
| Thực phẩm bảo quản lạnh (P1) | Hàng lạnh và đông lạnh |

Một sản phẩm có thể có nhiều biến thể. Mỗi biến thể có mã SKU, giá, tồn kho, hình ảnh, khối lượng và quy cách riêng. Ví dụ, khách chọn gói cà phê 250 g hoặc 500 g ngay trên cùng trang sản phẩm. Thông tin giá và tồn kho thay đổi theo lựa chọn.

Với sản phẩm theo mùa, P0 hiển thị mùa vụ và trạng thái “Đang vào mùa”, “Trái mùa” hoặc “Sắp thu hoạch”. P1 bổ sung đặt trước theo mùa vụ.

### Khám phá, tìm kiếm và bộ lọc (76–80)

Ngoài danh mục ngành hàng, khách có thể khám phá đặc sản theo vùng miền, tìm sản phẩm OCOP đã xác minh theo hạng sao hoặc xem từng HTX cùng câu chuyện, vùng nguyên liệu và sản phẩm của HTX đó.

Trong P0, khách có thể tìm theo tên sản phẩm, HTX, gian hàng, thương hiệu, địa phương, vùng nguyên liệu hoặc từ khóa đặc sản. Sàn gợi ý khi nhập và hỗ trợ tìm kiếm tiếng Việt có dấu hoặc không dấu, không phân biệt chữ hoa và chữ thường. Ví dụ, người dùng nhập “ca phe dak lak” có thể tìm thấy “Cà phê Đắk Lắk” và chuyển giữa ba nhóm kết quả Sản phẩm, Gian hàng và Hợp tác xã.

| Tác vụ | Hành vi trong P0 |
| --- | --- |
| Lọc sản phẩm | Kết hợp danh mục, địa phương, khoảng giá, hạng sao OCOP, điểm đánh giá khách hàng, tình trạng còn hàng và khả năng giao đến địa chỉ đã chọn. |
| Sắp xếp | Mặc định theo mức độ liên quan. Khách có thể chọn bán chạy, mới nhất, giá tăng dần, giá giảm dần hoặc đánh giá cao. |
| Không có kết quả | Gợi ý từ khóa gần đúng, danh mục liên quan, sản phẩm tương tự và cho phép bỏ bớt bộ lọc. |

P1 bổ sung sửa lỗi chính tả và tìm kiếm theo ngữ nghĩa.

### Trang sản phẩm và tương tác với người bán (81–85)

Trong P0, trang chi tiết cho phép người mua thực hiện các tác vụ sau.

- Xem thư viện ảnh, giá, biến thể, tồn kho, chọn số lượng, thêm vào giỏ hoặc mua ngay.
- Xem câu chuyện sản phẩm, nguồn gốc, nhà sản xuất, HTX, vùng nguyên liệu, thông tin truy xuất và hồ sơ OCOP đã xác minh nếu có.
- Kiểm tra cách bảo quản, hạn sử dụng nếu có, khả năng giao đến địa chỉ nhận, phí và thời gian giao dự kiến, chính sách đổi trả.
- Đọc đánh giá, đặt câu hỏi công khai để người bán trả lời, xem sản phẩm liên quan, lưu sản phẩm yêu thích và theo dõi gian hàng hoặc HTX.

Sàn hiển thị riêng hạng OCOP đã xác minh và điểm đánh giá của người mua trên trang sản phẩm và trong bộ lọc. Ví dụ, cùng một sản phẩm có thể mang huy hiệu “OCOP 4 sao” và có “4,8/5 từ 126 lượt đánh giá”. Các con số này chỉ dùng để minh họa.

Trong P1, người bán có thể đăng video giới thiệu sản phẩm và quy trình sản xuất. Người mua có thể trò chuyện riêng theo thời gian thực với người bán và so sánh tối đa bốn sản phẩm cùng nhóm theo giá trên đơn vị, nguồn gốc, hạng OCOP, quy cách và đánh giá.

### Đánh giá sau mua và uy tín gian hàng (86–90)

Trong P0, người mua đã nhận hàng thành công được đăng một đánh giá cho mỗi dòng sản phẩm trong đơn. Mua nhiều đơn vị trên cùng dòng vẫn tính là một lượt đánh giá. Mỗi đánh giá gồm điểm từ 1 đến 5 sao, nhận xét và tối đa 5 ảnh. Khách được chỉnh sửa một lần trong vòng 7 ngày kể từ khi đăng. Sàn lưu lịch sử chỉnh sửa.

Người bán có thể phản hồi hoặc báo cáo đánh giá có dấu hiệu vi phạm. Kiểm duyệt viên có quyền ẩn đánh giá vi phạm và phải ghi rõ lý do. Người bán không có quyền tự xóa đánh giá của khách.

Trong P0, trang gian hàng và trang HTX công khai các chỉ số sau. Sàn hiển thị số lượt đánh giá hoặc số đơn, số câu hỏi làm căn cứ cho từng chỉ số tương ứng để khách biết quy mô dữ liệu.

| Chỉ số | Cách xác định |
| --- | --- |
| Điểm đánh giá trung bình | Tổng điểm các đánh giá hợp lệ chia cho số đánh giá hợp lệ. |
| Tỷ lệ xác nhận đúng hạn | Số đơn xác nhận đúng hạn chia cho số đơn cần xác nhận. |
| Tỷ lệ hủy do người bán | Số đơn hủy thuộc trách nhiệm người bán chia cho tổng số đơn tiếp nhận. |
| Tỷ lệ bàn giao đúng hạn | Số đơn bàn giao đúng hạn chia cho số đơn đến hạn bàn giao. |
| Tỷ lệ phản hồi | Số câu hỏi hợp lệ đã được trả lời chia cho tổng số câu hỏi hợp lệ. |
| Sản phẩm OCOP đã xác minh | Đếm sản phẩm có hồ sơ OCOP đã xác minh và còn hiệu lực. |
| Thời gian hoạt động | Tính từ ngày gian hàng được kích hoạt. |

Trong 30 ngày đầu kể từ khi kích hoạt, gian hàng có nhãn “Gian hàng mới”. Khi chưa có dữ liệu để tính một chỉ số, chẳng hạn chưa có đơn đến hạn bàn giao, sàn hiển thị “Chưa đủ dữ liệu” cho riêng chỉ số đó.

P1 bổ sung video đánh giá của khách hàng, huy hiệu uy tín và xếp hạng gian hàng với tiêu chí công khai.

### Nhóm sản phẩm và điều kiện giao hàng

Sàn áp dụng quy định về bảo quản, đóng gói, hạn sử dụng (nếu có), phạm vi giao hàng và đổi trả theo từng nhóm sản phẩm. Điều kiện bảo quản của từng mặt hàng quyết định giai đoạn hỗ trợ, kể cả khi các mặt hàng thuộc cùng một ngành hàng.

| Giai đoạn | Nhóm sản phẩm | Ví dụ và phạm vi áp dụng |
| --- | --- | --- |
| P0 | Hàng bảo quản ở điều kiện thông thường | Thực phẩm khô, thực phẩm đóng chai hoặc đóng hộp, đồ uống, dược liệu, sản phẩm chăm sóc cá nhân, đồ thủ công mỹ nghệ và quà lưu niệm đáp ứng điều kiện này. |
| P0 | Nông sản tươi có thể giao ở điều kiện thông thường | Sàn kiểm tra vùng giao, thời gian vận chuyển, điều kiện bảo quản và hạn sử dụng còn lại của lô hàng trước khi cho phép đặt mua. |
| P1 | Hàng cần bảo quản lạnh hoặc đông lạnh | Bao gồm nông sản tươi cần giữ lạnh, thịt, hải sản và thực phẩm đông lạnh. Chỉ mở bán trên tuyến đã kiểm tra khả năng đóng gói, duy trì điều kiện bảo quản và đáp ứng thời gian giao. |

Ví dụ, cùng một HTX bán xoài sấy, xoài tươi và xoài đông lạnh. Trong P0, khách có thể mua xoài sấy theo phạm vi giao thông thường của sản phẩm và mua xoài tươi khi đáp ứng các điều kiện giao nông sản tươi. Xoài đông lạnh thuộc P1.

### Kiểm tra điều kiện giao nông sản tươi trong P0

Người bán chọn các tỉnh, thành phố có thể giao đến và đặt thời gian giao tối đa cho từng sản phẩm. Khi người mua nhập hoặc thay đổi địa chỉ nhận hàng, sàn dùng dữ liệu vận chuyển mô phỏng để kiểm tra từng mặt hàng. Trước khi chốt đơn, sàn kiểm tra lại các điều kiện sau.

- Địa chỉ nhận thuộc vùng giao mà người bán đã chọn cho sản phẩm.
- Thời gian vận chuyển dự kiến từ điểm lấy hàng đến địa chỉ nhận không vượt quá giới hạn của sản phẩm. Tuyến giao đáp ứng yêu cầu bảo quản trong suốt hành trình.
- Các lô đủ điều kiện tại thời điểm dự kiến giao có đủ số lượng người mua yêu cầu. Sàn tính đến thời gian bảo quản và hạn sử dụng còn lại của từng lô.

Nếu một điều kiện không đạt, sàn chặn đặt mua mặt hàng đó và hiển thị lý do cụ thể, chẳng hạn ngoài vùng giao, giao quá thời gian cho phép hoặc thiếu hàng còn đủ hạn sử dụng khi nhận.

**Ví dụ với dữ liệu mô phỏng.** Một HTX đặt giới hạn giao dâu tây là 24 giờ, bơ là 48 giờ và khoai lang là 72 giờ. Với địa chỉ thuộc cả ba vùng giao và hành trình dự kiến 36 giờ, dâu tây vượt giới hạn 12 giờ. Bơ và khoai lang đạt điều kiện thời gian, còn phải đáp ứng yêu cầu bảo quản và hạn sử dụng của từng lô. Các mốc này là cấu hình mẫu của HTX trong bản demo.

### Xử lý chứng nhận OCOP hết hiệu lực trong P0

1. **Trước hạn 90, 30 và 7 ngày**, sàn gửi cảnh báo cho người bán để chuẩn bị và nộp hồ sơ gia hạn.
2. **Khi chứng nhận hết hiệu lực**, nếu chưa có hồ sơ gia hạn hoặc chứng nhận mới đã được xác minh và còn hiệu lực, sàn tự động gỡ huy hiệu OCOP, loại sản phẩm khỏi kết quả lọc theo hạng sao và tạm ngừng nhận đơn mới cho sản phẩm đó.
3. **Để mở bán lại dưới dạng sản phẩm địa phương**, quản trị viên kiểm tra điều kiện bán, nội dung và hình ảnh. Người bán phải gỡ các thông tin khiến người mua hiểu rằng chứng nhận cũ vẫn còn hiệu lực. Sàn chỉ mở lại sau khi quản trị viên duyệt.
4. **Để khôi phục huy hiệu**, quản trị viên xác minh hồ sơ gia hạn hoặc chứng nhận mới. Sàn hiển thị hạng sao và thời hạn theo hồ sơ còn hiệu lực đã được xác minh.

Sàn lưu lịch sử chứng nhận, đơn hàng và đánh giá. Mỗi đơn hàng giữ thông tin chứng nhận tại thời điểm mua, kể cả khi sản phẩm được công nhận lại với hạng sao khác.

### Đơn đã đặt khi chứng nhận OCOP còn hiệu lực (P0)

Khi chứng nhận hết hạn thông thường, sàn xử lý theo tình trạng giao hàng tại thời điểm hết hạn.

| Tình trạng giao hàng | Cách xử lý |
| --- | --- |
| Chưa bàn giao cho đơn vị vận chuyển | Sàn thông báo cho người mua và tạm dừng bàn giao để người mua chọn tiếp tục hoặc hủy đơn. |
| Đang vận chuyển | Sàn thông báo cho người mua và đơn vị vận chuyển tiếp tục giao hàng. |
| Đã giao thành công | Sàn giữ thông tin chứng nhận tại thời điểm đặt hàng trong lịch sử đơn. |

Hai tình huống sau được ưu tiên xử lý ở mọi giai đoạn giao hàng.

- **Chứng nhận bị thu hồi do vi phạm** — Sàn tạm dừng xử lý các đơn liên quan và chuyển quản trị viên kiểm tra.
- **Có sự cố an toàn sản phẩm** — Sàn kích hoạt quy trình cách ly và thu hồi lô hàng bị ảnh hưởng, truy xuất các đơn liên quan, kể cả đơn đã giao.

### Chờ người mua xác nhận lại đơn (P0)

Khi chứng nhận OCOP hết hạn thông thường trước lúc bàn giao hàng, sàn thông báo lý do, cho người mua chọn tiếp tục hoặc hủy đơn và giữ tồn kho trong lúc chờ. Các mốc dưới đây tính từ lúc sàn gửi yêu cầu xác nhận lại lần đầu và chỉ áp dụng nếu người mua chưa phản hồi.

| Thời gian đã trôi qua | Hành động của sàn |
| --- | --- |
| 12 giờ | Nhắc người mua xác nhận lại đơn. |
| 24 giờ | Chuyển yêu cầu cho bộ phận chăm sóc khách hàng (CSKH) để liên hệ trực tiếp. |
| 48 giờ | Tự động hủy đơn. |

Khi người mua phản hồi hoặc đơn đã bị hủy, sàn dừng các bước chờ còn lại. Nếu người mua chọn tiếp tục, người bán tiếp tục xử lý đơn. Nếu người mua chọn hủy hoặc sàn tự động hủy, sàn giải phóng lượng hàng đã giữ và hoàn tiền nếu đã thu. Sàn lưu lịch sử thông báo, liên hệ của CSKH và phản hồi của người mua để xử lý khiếu nại.

## Kho hàng và truy xuất nguồn gốc

### Tồn kho theo lô

Trong P0, mỗi gian hàng có một kho. Chủ gian hàng và nhân viên kho được phân quyền có thể nhập hàng và điều chỉnh tồn kho. Mỗi lần điều chỉnh phải ghi lý do, người thực hiện, thời điểm, lô và số lượng trước, sau khi điều chỉnh.

Sàn theo dõi tồn kho theo từng quy cách bán (SKU) và lô hàng. Khi soạn hàng, sàn loại các lô đang cách ly, đã hết hạn hoặc không còn đủ thời hạn sử dụng khi giao đến khách. Trong các lô đủ điều kiện có hạn sử dụng, sàn ưu tiên xuất lô hết hạn sớm nhất (FEFO). Người soạn ghi nhận lô thực xuất và số lượng của từng lô cho từng dòng sản phẩm trong đơn.

| Cảnh báo | Quy tắc trong P0 |
| --- | --- |
| Sắp hết hàng | Người bán đặt ngưỡng tồn khả dụng cho từng SKU, mặc định 10 đơn vị. |
| Cận hạn | Sàn xác định thời điểm cảnh báo theo cấu hình của nhóm hàng và hạn sử dụng thực tế của từng lô. |

Người bán có thể bán hàng cận hạn nếu lô vẫn đáp ứng thời hạn sử dụng tối thiểu tại thời điểm giao dự kiến. Trước khi đặt hàng, người mua thấy rõ tình trạng cận hạn, hạn sử dụng và giá theo chính sách giảm giá riêng cho hàng cận hạn.

Trong P1, một gian hàng có thể quản lý nhiều kho và điều chuyển hàng giữa các kho theo lô.

### Nhật ký sản xuất và mã QR

Trong P0, người sản xuất ghi lại các công đoạn chính, ngày thực hiện và hình ảnh minh chứng của từng lô. Hồ sơ lô liên kết với người trực tiếp sản xuất, vùng nguyên liệu và quy cách sản phẩm.

Mỗi lô có một mã QR truy xuất. Khách có thể quét mã và xem trang công khai mà không cần đăng nhập. Trang này hiển thị thông tin công khai của HTX và đơn vị sản xuất, vùng nguyên liệu, mã lô, quy cách, ngày sản xuất, hạn sử dụng nếu có, thông tin OCOP đã xác minh, các công đoạn sản xuất và đóng gói đã công bố, cùng cảnh báo thu hồi liên quan. Dữ liệu cá nhân, giấy tờ xác minh riêng tư và thông tin đơn hàng chỉ dành cho người có quyền truy cập.

Trong P1, sàn bổ sung nhật ký chi tiết theo ngành hàng và mã định danh riêng cho từng đơn vị sản phẩm khi cần.

### Cách ly và thu hồi lô

Khi phát hiện lô có vấn đề, sàn cách ly lô và ngừng cấp hàng từ lô đó. Người phụ trách kiểm tra lượng hàng tồn, các đơn đang giữ hàng và các dòng đơn đã xuất từ lô. Sàn thông báo cho người mua bị ảnh hưởng, theo dõi quá trình thu hồi và ghi kết quả xử lý. Các lô khác của cùng SKU tiếp tục được xét theo điều kiện của từng lô.

## Giỏ hàng và thanh toán nhiều gian hàng

Trong P0, người mua có thể thêm sản phẩm từ nhiều gian hàng vào cùng một giỏ và xác nhận đặt hàng một lần cho tất cả mặt hàng đủ điều kiện giao đến địa chỉ đã chọn.

Nếu có mặt hàng chưa thể giao, sàn giữ mặt hàng đó trong giỏ, đánh dấu và nêu rõ lý do. Sàn tính lại tiền hàng, phí vận chuyển từng đơn và tổng số tiền phải trả dựa trên các mặt hàng đủ điều kiện. Người mua xem lại danh sách và xác nhận tổng mới trước khi thanh toán. Nếu toàn bộ giỏ đều chưa thể giao, sàn giữ nguyên giỏ và tạm khóa nút đặt hàng.

Trước khi người mua xác nhận, sàn nhóm sản phẩm theo gian hàng, sau đó tách các mặt hàng có yêu cầu bảo quản, đóng gói hoặc thời gian giao không tương thích thành các đơn riêng. Các mặt hàng cùng gian hàng có thể giao chung được gộp vào một đơn. Người mua thấy danh sách mặt hàng, phí vận chuyển, thời gian giao dự kiến và số tiền phải trả của từng đơn.

Mỗi đơn có mã đơn, vận đơn, trạng thái thanh toán, thông tin truy xuất theo lô và quy trình hậu mãi riêng. Khi một đơn bị hủy, sàn xử lý tồn kho và khoản hoàn của đơn đó. Các đơn khác trong cùng lần đặt hàng, kể cả của cùng người bán, tiếp tục được xử lý độc lập.

Ví dụ, người mua đặt một lần cho cà phê, mật ong và nước mắm từ ba HTX. Sàn tạo ba đơn. Nếu chứng nhận OCOP của mật ong hết hạn trước khi bàn giao, chỉ đơn mật ong cần người mua xác nhận lại. Hai HTX còn lại vẫn có thể giao cà phê và nước mắm.

Trong P1, người mua có thể chọn mua từ một số gian hàng trong giỏ và để dành sản phẩm của các gian hàng khác cho lần sau. Người mua có thể áp dụng mã giảm giá theo điều kiện của từng mã. Sàn tính phí vận chuyển riêng cho từng đơn thuộc các gian hàng được chọn.

Với sản phẩm chưa thể giao, P1 gợi ý đổi địa chỉ nhận hàng hoặc tìm sản phẩm tương tự từ HTX gần hơn có thể giao đến địa chỉ đã chọn. Người mua có thể đăng ký nhận thông báo khi sản phẩm có thể giao trở lại.

### Giữ tồn kho khi đặt hàng (P0)

Người mua có thể thêm sản phẩm vào giỏ và xem trang thanh toán mà chưa giữ hàng. Khi người mua bấm “Xác nhận đặt hàng”, sàn kiểm tra lại tồn khả dụng và giữ ngay số lượng đã xác nhận cho từng đơn theo gian hàng.

| Phương thức | Thời hạn giữ hàng | Khi nào chuyển sang đã phân bổ |
| --- | --- | --- |
| VietQR và VNPAY Sandbox | Mặc định 15 phút kể từ khi giữ hàng thành công. Quản trị viên có thể cấu hình thời hạn này. | Sàn xác nhận thanh toán thành công trong thời hạn giữ hàng. |
| COD | Giữ hàng trong lúc chờ người bán xác nhận đơn. | Người bán xác nhận đơn COD. |

Khi chuyển từ giữ hàng sang phân bổ, sàn chỉ tính lượng hàng dành cho đơn một lần. Nếu hết thời hạn chờ thanh toán hoặc đơn bị hủy trước khi bàn giao cho bên vận chuyển, sàn giải phóng lượng hàng đã giữ hoặc phân bổ đúng một lần. Với đơn đã thanh toán phải chờ người mua xác nhận lại do chứng nhận OCOP hết hạn, sàn tiếp tục dành hàng cho đơn theo quy trình chờ phản hồi tối đa 48 giờ.

Nếu nhiều người cùng đặt vượt số lượng khả dụng, sàn ưu tiên yêu cầu giữ hàng thành công trước. Ví dụ, kho còn 5 hộp dâu tây và hai khách cùng đặt 4 hộp. Sau khi giữ 4 hộp cho khách đầu tiên, sàn báo cho khách còn lại rằng chỉ còn 1 hộp và yêu cầu xác nhận lại nếu khách muốn đổi số lượng.

### Thời hạn người bán xác nhận đơn (P0)

Sàn tính thời gian riêng cho từng đơn theo gian hàng, kể từ khi đơn chuyển sang trạng thái “Chờ người bán xác nhận”. Quản trị viên có thể điều chỉnh các mốc mặc định sau.

| Nhóm hàng | Nhắc lần đầu | Nhắc lần cuối | Hạn xác nhận |
| --- | ---: | ---: | ---: |
| Nông sản tươi | Sau 2 giờ | Sau 5 giờ | 6 giờ |
| Hàng thông thường | Sau 12 giờ | Sau 22 giờ | 24 giờ |

Trong P0, sàn tách nông sản tươi và hàng thông thường của cùng gian hàng thành các đơn riêng. Mỗi đơn áp dụng mốc nhắc và hạn xác nhận của nhóm hàng tương ứng.

Sàn chỉ gửi nhắc nhở khi đơn còn chờ người bán xác nhận. Nếu quá hạn mà người bán chưa xác nhận, sàn tự động hủy riêng đơn quá hạn, giải phóng lượng hàng đã giữ hoặc đã phân bổ, hoàn phần tiền đã thu cho đơn và thông báo cho người mua.

Sàn ghi nhận kết quả xác nhận đúng hạn hoặc quá hạn của từng đơn để thống kê tỷ lệ xác nhận đúng hạn theo người bán.

### Phương thức thanh toán

Trong P0, người mua có thể thanh toán trực tuyến chung cho tất cả các đơn hoặc thanh toán riêng từng đơn. Khi thanh toán riêng, người mua chọn COD, VietQR hoặc VNPAY Sandbox cho từng đơn và có thể kết hợp cả ba phương thức trong một lần đặt hàng. Quy tắc này áp dụng cả khi các đơn thuộc cùng một gian hàng. Toàn bộ luồng thu tiền, hoàn tiền và chi trả cho người bán sử dụng dữ liệu thử nghiệm.

| Phương thức | Cách thanh toán khi một lần đặt hàng tạo ra nhiều đơn |
| --- | --- |
| Thanh toán khi nhận hàng (COD) | Người mua trả tiền hàng và phí vận chuyển của từng đơn khi nhận đơn đó. Sàn theo dõi số tiền đã thu riêng cho từng đơn. |
| Chuyển khoản qua VietQR | Khi thanh toán chung, sàn tạo một mã QR cho tổng tiền các đơn. Khi thanh toán riêng, mỗi đơn có mã QR và mã tham chiếu thanh toán riêng, gồm đúng số tiền hàng và phí giao của đơn đó. |
| VNPAY Sandbox | Người mua thực hiện một giao dịch thử nghiệm cho tổng tiền các đơn hoặc một giao dịch riêng cho mỗi đơn. |

Sàn đối chiếu từng giao dịch theo mã tham chiếu và số tiền. Khi thanh toán chung thành công, sàn phân bổ số tiền theo giá trị đã chốt của từng đơn. Khi thanh toán riêng, chỉ đơn tương ứng được cập nhật. Nếu một đơn hết hạn chờ thanh toán, sàn giải phóng hàng của đơn đó và tiếp tục xử lý các đơn đã thanh toán. Mỗi đơn được theo dõi, hoàn tiền và đối soát độc lập trong cả hai trường hợp.

Ví dụ, đơn dâu tây có tổng tiền 230.000 đồng và đơn cà phê, mật ong có tổng tiền 320.000 đồng, đã gồm phí vận chuyển. Người mua có thể trả trực tuyến một lần 550.000 đồng hoặc thực hiện hai giao dịch 230.000 đồng và 320.000 đồng. Với COD, người mua trả riêng khi nhận từng đơn.

Ví dụ, khách chọn COD cho đơn dâu tây 230.000 đồng, VietQR cho đơn cà phê 320.000 đồng và VNPAY Sandbox cho đơn mật ong 450.000 đồng. Nếu khách đã trả tiền cà phê nhưng để quá hạn thanh toán đơn mật ong, sàn chỉ giải phóng hàng của đơn mật ong. Đơn cà phê vẫn ghi nhận đã thanh toán và đơn dâu tây vẫn thu 230.000 đồng khi giao.

Trong P1, người mua có thể gộp các đơn dùng cùng một phương thức trực tuyến thành một giao dịch. Ví dụ, nếu khách chọn VietQR cho cả cà phê và mật ong, khách có thể dùng một mã QR trị giá 770.000 đồng. Đơn dâu tây vẫn thu COD riêng. Sàn cũng bổ sung MoMo, ZaloPay và thanh toán bằng thẻ ngân hàng qua đối tác thanh toán.

### Vận chuyển theo gian hàng

Ngay khi báo giá, sàn cộng thời gian chuẩn bị của nhóm hàng với thời gian vận chuyển một lần cho mỗi đơn. Hàng tươi có 12 giờ chuẩn bị, các nhóm còn lại 48 giờ. Ví dụ, trên tuyến 4 giờ, người mua thấy 16 giờ cho đơn dâu và 52 giờ cho đơn cà phê cùng mật ong. Hạn xác nhận 6 hoặc 24 giờ được theo dõi riêng. Giới hạn thời gian trên tuyến vẫn tính từ điểm lấy hàng. Khi kiểm tra hạn dùng của lô, sàn dùng thời điểm giao dự kiến đã gồm chuẩn bị.

Khi khách xác nhận đặt hàng, sàn chốt thời điểm giao theo thời lượng đã báo cho từng đơn. Đổi địa chỉ chỉ tính lại chặng vận chuyển, không cấp thêm một khoảng chuẩn bị. Đơn đã đặt trước thay đổi giữ nguyên mốc đã chốt.

Tính từ lúc người bán xác nhận đơn, thời hạn mặc định để bàn giao cho bên vận chuyển là 12 giờ với hàng tươi và 48 giờ với hàng thông thường. Quản trị viên có thể thay đổi các mốc này. Nếu thời gian vận chuyển dự kiến đòi hỏi bàn giao sớm hơn để kịp cam kết với khách, sàn áp dụng mốc sớm hơn. Đây là căn cứ tính tỷ lệ bàn giao đúng hạn.

Trong P0, sàn mô phỏng quá trình vận chuyển riêng cho từng đơn theo gian hàng.

1. Người bán quản lý địa chỉ lấy hàng của gian hàng. Khi người mua nhập địa chỉ nhận, sàn kiểm tra phạm vi giao của từng sản phẩm và báo rõ mặt hàng nào chưa thể giao đến địa chỉ đó.
2. Sàn hiển thị các lựa chọn giao tiêu chuẩn và giao nhanh mà tuyến và mặt hàng hỗ trợ. Người mua mặc định chịu phí vận chuyển. Trước khi xác nhận đặt hàng, người mua xem phí và thời gian giao dự kiến của từng đơn theo hình thức đã chọn. Quản trị viên cấu hình bảng giá mô phỏng theo vùng giao, khối lượng và loại hàng.
3. Khi người bán chuẩn bị gửi hàng, sàn tạo mã vận đơn mô phỏng riêng cho từng đơn. Người mua và người bán có thể theo dõi các mốc bàn giao, đang giao, giao thành công hoặc giao thất bại của từng đơn.
4. Sau lần giao đầu thất bại, hàng thông thường được giao lại tối đa hai lần. Hàng tươi được giao lại tối đa một lần nếu vẫn đáp ứng điều kiện bảo quản và thời hạn giao. Khi hết số lần hoặc không còn đủ điều kiện giao lại, sàn theo dõi việc hoàn hàng về người bán. Sàn ghi nhận từng lần giao và theo dõi riêng số tiền cần thu, kết quả thu hộ COD của từng đơn.

Trong P1, sàn tích hợp API của đối tác vận chuyển. HTX cũng có thể tự giao hàng trong khu vực địa phương và cập nhật tình trạng giao hàng trên sàn. Người mua có thể chọn đối tác vận chuyển phù hợp. Người bán hoặc sàn có thể tài trợ một phần hoặc toàn bộ phí giao hàng.

### Đổi địa chỉ và hủy đơn (P0)

| Thời điểm | Đổi địa chỉ nhận | Hủy đơn |
| --- | --- | --- |
| Trước khi người bán xác nhận | Người mua được đổi sau khi sàn kiểm tra lại vùng giao, điều kiện vận chuyển và phí. Nếu tổng tiền thay đổi, người mua phải đồng ý với tổng mới. | Người mua tự hủy ngay. |
| Người bán đã xác nhận, hàng chưa bàn giao cho bên vận chuyển | Đã hết thời hạn tự đổi địa chỉ. | Người mua vẫn được tự hủy ngay, kể cả khi hàng đã đóng gói hoặc đã có mã vận đơn. |
| Bên vận chuyển đã nhận hàng | Xử lý theo quy trình giao nhận. | Sàn ngừng cho phép hủy trực tiếp và chuyển sang quy trình giao nhận, hoàn hàng. |

Mốc kết thúc quyền tự hủy là lúc bên vận chuyển thực tế nhận hàng. Trước mốc này, thao tác hủy có hiệu lực ngay và không cần người bán phê duyệt. Sàn dừng bàn giao, thông báo cho người bán, xử lý tồn kho và hoàn khoản đã thu của riêng đơn bị hủy. Nếu khách thanh toán chung, các đơn còn lại vẫn được xử lý theo trạng thái của từng đơn.

### Tách đơn và thu COD trong cùng một gian hàng

Ví dụ, khách mua dâu tây, cà phê và mật ong của cùng một HTX. Dâu tây cần giao nhanh, còn cà phê và mật ong có thể đóng gói và giao chung. Sàn tạo hai đơn COD.

| Đơn | Hạn người bán xác nhận | Tiền hàng | Phí giao | Thu khi giao thành công |
| --- | ---: | ---: | ---: | ---: |
| Dâu tây | 6 giờ | 200.000 đ | 30.000 đ | 230.000 đ |
| Cà phê và mật ong | 24 giờ | 300.000 đ | 20.000 đ | 320.000 đ |

Nếu khách nhận dâu tây vào thứ Hai, người giao thu 230.000 đồng và sàn bắt đầu tính thời hạn xác nhận đã nhận hàng cho đơn dâu tây. Nếu đơn cà phê và mật ong giao thất bại vào thứ Ba, khoản 320.000 đồng chỉ được thu khi giao lại thành công. Mốc hoàn thành và đối soát của đơn dâu tây được tính độc lập.

Trong P1, sàn so sánh chi phí vận chuyển giữa các cách nhóm hàng đáp ứng yêu cầu bảo quản, đóng gói và thời gian giao để chọn phương án tách đơn phù hợp.

### Thời điểm hoàn thành đơn hàng

Trong cả P0 và P1, sàn áp dụng cùng một thời hạn cho mọi nhóm sản phẩm. Mỗi đơn theo gian hàng có thời hạn riêng, tính từ khi bên giao hàng xác nhận đã giao đủ hàng của đơn đó.

- Người mua có thể chọn “Đã nhận hàng” để hoàn thành đơn ngay sau khi nhận đủ hàng.
- Sau 24 giờ, sàn nhắc người mua nếu đơn vẫn chờ xác nhận và chưa có khiếu nại.
- Sau 72 giờ, sàn tự động hoàn thành đơn nếu người mua chưa xác nhận và đơn không có khiếu nại đang xử lý.

Khi có khiếu nại, sàn tạm dừng tự động hoàn thành, đối soát và chi trả đối với đơn liên quan trong thời gian xử lý. Người mua vẫn có thể khiếu nại sau khi đơn hoàn thành theo chính sách hậu mãi.

### Đổi trả, khiếu nại và hoàn tiền

Trong P0, người mua có thể yêu cầu đổi trả một phần đơn bằng cách chọn từng dòng sản phẩm và số lượng thực tế cần đổi trả. Sàn cấu hình thời hạn khiếu nại riêng cho hàng tươi, hàng thông thường và hàng dễ vỡ. Phản ánh liên quan đến an toàn sản phẩm được tiếp nhận theo quy trình riêng, kể cả khi đã hết thời hạn khiếu nại thông thường.

Người bán tiếp nhận khiếu nại trước. Khi quá hạn phản hồi hoặc có tranh chấp, bộ phận chăm sóc khách hàng (CSKH) của sàn can thiệp. Quản trị viên xử lý các trường hợp cần phân xử.

Sàn mô phỏng hoàn tiền theo phương thức thanh toán ban đầu cho phần hàng được duyệt hoàn hoặc đơn đã hủy. Với COD đã thu tiền, sàn sử dụng thông tin nhận hoàn tiền đã xác minh của người mua. Đơn COD chưa thu tiền không phát sinh khoản hoàn. Trong P1, sàn tích hợp đối tác thanh toán để thực hiện và cập nhật kết quả hoàn tiền.

### Dòng tiền và đối soát theo gian hàng

Trong P0, sàn mô phỏng việc ghi nhận thanh toán tập trung và theo dõi riêng từng đơn theo gian hàng.

1. Với VietQR hoặc VNPAY Sandbox, sàn ghi nhận từng giao dịch thử nghiệm thành công cho đúng đơn hoặc nhóm đơn mà giao dịch đó thanh toán. Với COD, sàn ghi nhận khoản thu của từng đơn khi có xác nhận thu hộ.
2. Người bán xác nhận đơn và giao hàng. Sàn theo dõi riêng việc giao hàng, thu tiền của người mua và chi trả cho người bán.
3. Khi đơn hoàn thành, sàn đã ghi nhận khoản thu và đơn không có khiếu nại đang xử lý, sàn tính doanh thu, hoa hồng và các khoản điều chỉnh của từng đơn, gồm cả khoản hoàn nếu có. Sàn ghi nhận số tiền đủ điều kiện chi trả cho từng người bán.
4. Vào thứ Hai hằng tuần, sàn đối chiếu số liệu từng đơn với báo cáo giao dịch hoặc thu hộ mẫu. Khi số liệu khớp, sàn mô phỏng chi trả và ghi nhận kết quả. Trạng thái “Đã chi” chỉ áp dụng khi có kết quả chi trả thành công.

Ví dụ, khách đã nhận đơn COD nhưng báo cáo thu hộ chưa về. Đơn hiển thị “Đã giao” và “Chờ đối soát”. Người bán có thể theo dõi khoản này riêng với các đơn đã được chi trả.

Trong P1, sàn tích hợp đối tác thanh toán để phân bổ doanh thu cho từng người bán và khấu trừ hoa hồng. Sàn đối soát và cập nhật kết quả chi trả theo dữ liệu của đối tác.

### Kỳ đối soát và trang doanh thu của người bán

Sàn áp dụng lịch đối soát và chi trả vào thứ Hai hằng tuần cho cả P0 và P1. Mỗi kỳ, sàn tự động tổng hợp các đơn đủ điều kiện chưa được chi trả, lập bảng đối soát riêng cho từng người bán và chi trả các khoản đã đối soát khớp. Sàn theo dõi riêng các khoản đang chờ xác nhận thu tiền hoặc đang có khiếu nại để xét lại trong kỳ tiếp theo khi đủ điều kiện.

Trên trang doanh thu, người bán có thể xem doanh thu phát sinh, phần doanh thu đang chờ đơn hoàn thành, hoa hồng sàn, khoản tạm giữ do khiếu nại và số tiền đủ điều kiện chi trả. Người bán có thể tra cứu lịch sử đối soát, kết quả chi trả và xuất báo cáo doanh thu theo từng kỳ.

### Doanh thu và hoa hồng của sàn

Trong P0, người bán được miễn phí đăng ký gian hàng và đăng sản phẩm. Sàn mô phỏng thu hoa hồng theo một tỷ lệ chung cho mọi ngành hàng. Tỷ lệ mặc định là 3% và quản trị viên có thể thay đổi tỷ lệ này trong trang quản trị.

Sàn tính hoa hồng riêng cho từng đơn theo gian hàng thành công bằng cách nhân tỷ lệ hoa hồng với tiền hàng thực bán. Phí vận chuyển được tính riêng. Đơn bị hủy hoặc được hoàn toàn bộ tiền hàng có hoa hồng bằng 0. Khi hoàn một phần tiền hàng, sàn tính lại hoa hồng trên phần tiền hàng còn lại.

Ví dụ, một đơn có tiền hàng 500.000 đồng và phí vận chuyển 30.000 đồng. Với tỷ lệ 3%, tiền hàng người bán nhận trước các điều chỉnh khác được tính như sau.

| Tình huống | Tiền hàng thực bán | Hoa hồng | Tiền hàng người bán nhận |
| --- | ---: | ---: | ---: |
| Giao thành công, khách giữ toàn bộ hàng | 500.000 đ | 15.000 đ | 485.000 đ |
| Hoàn 100.000 đồng tiền hàng | 400.000 đ | 12.000 đ | 388.000 đ |
| Hủy đơn hoặc hoàn toàn bộ tiền hàng | 0 đ | 0 đ | 0 đ |

Trong P1, sàn bổ sung dịch vụ quảng cáo và gian hàng nâng cao cho người bán có nhu cầu, đồng thời triển khai chương trình hỗ trợ HTX.

## Quản trị sàn và báo cáo

### Dashboard theo vai trò (91–95)

Trong P0, quản trị viên, người bán, quản lý HTX và từng bộ phận nghiệp vụ có dashboard phù hợp với vai trò đang sử dụng. Mỗi người chỉ xem được dữ liệu thuộc phạm vi được cấp quyền. Dashboard lấy số liệu khi tải trang và tự làm mới sau mỗi 5 phút.

Người dùng có thể chọn hôm nay, 7 ngày, 30 ngày, tháng, quý, năm hoặc khoảng thời gian tùy chỉnh. Dashboard so sánh với kỳ trước, hiển thị chênh lệch tuyệt đối và tỷ lệ tăng giảm khi có đủ dữ liệu để tính.

| Nhóm chỉ số | Số liệu theo dõi |
| --- | --- |
| Tài chính | Tổng giá trị hàng hóa giao thành công (GMV), doanh thu hoa hồng, tiền hoàn và khoản chờ đối soát. |
| Đơn hàng | Tổng đơn, đơn mới, đơn hoàn thành, đơn hủy và tỷ lệ giao thành công. |
| Người dùng | Tổng tài khoản, khách hàng mới, khách mua lại và người dùng đang hoạt động. |
| Người bán | Số HTX, hộ kinh doanh, cơ sở sản xuất, doanh nghiệp và gian hàng đang hoạt động. |
| Sản phẩm | Tổng sản phẩm, sản phẩm mới, bán chạy, hết hàng và cận hạn. |
| OCOP | Số sản phẩm theo hạng sao, chứng nhận sắp hết hạn và hồ sơ chờ xác minh. |
| Truy xuất | Số lô đang lưu hành, lượt quét QR, số lô cách ly và thu hồi. |
| Hậu mãi | Khiếu nại mới, tỷ lệ đổi trả và thời gian xử lý trung bình. |
| Địa phương | Bảng và biểu đồ doanh thu, sản lượng, số HTX và sản phẩm theo tỉnh, thành phố. |

Dashboard và báo cáo đơn hàng hiển thị hai tỷ lệ theo cùng kỳ và phạm vi gian hàng. Tỷ lệ giao thành công lấy số đơn tạo và giao đủ trong kỳ chia số đơn được tạo trong kỳ. Tỷ lệ đặt hàng trên lượt xem lấy số đơn được tạo trong kỳ chia tổng lượt mở trang chi tiết sản phẩm công khai trong kỳ. Một lần mở chỉ ghi nhận khi trang hiển thị. Gửi lại cùng mã lượt xem chỉ tính một lần. Nếu mẫu số bằng 0, hiển thị “Chưa đủ dữ liệu”. Lượt xem bắt đầu ghi từ migration 0034. Một lần mua có thể tạo nhiều đơn nên tỷ lệ đặt hàng trên lượt xem có thể vượt 100%.

Khi một lần đặt hàng tạo nhiều đơn, sàn tính giá trị hàng hóa theo từng đơn giao thành công. Mỗi đơn chỉ được tính một lần, kể cả khi người mua thanh toán chung. Trong P1, sàn cập nhật theo thời gian thực các chỉ số vận hành quan trọng và bổ sung bản đồ Việt Nam tương tác theo doanh thu, vùng sản xuất và mật độ HTX.

### Kiểm duyệt hồ sơ và sản phẩm (96–100)

Mọi người bán đều phải gửi sản phẩm mới cho kiểm duyệt viên xét duyệt trước khi đăng bán. Kiểm duyệt viên kiểm tra thông tin, nguồn gốc, hình ảnh và hồ sơ liên quan. Sau khi sản phẩm được duyệt, người bán có thể cập nhật trực tiếp giá và tồn kho. Thay đổi tên sản phẩm, xuất xứ, thành phần, hình ảnh nhãn, nhà sản xuất hoặc chứng nhận phải được duyệt lại trước khi công khai nội dung mới.

| Hồ sơ | Thời hạn xử lý mặc định trong P0 |
| --- | ---: |
| Người bán | 48 giờ |
| Sản phẩm | 24 giờ |
| Chứng nhận OCOP | 72 giờ |

Quản trị viên cấu hình thời hạn cho từng loại hồ sơ. Sàn cảnh báo khi quá hạn. Hồ sơ thiếu thông tin được trả lại để bổ sung và nộp lại. Khi từ chối, kiểm duyệt viên ghi rõ lý do. Người bán có thể bổ sung bằng chứng và yêu cầu xem xét lại. Quản trị viên phân xử, phê duyệt hoặc giữ quyết định từ chối. Sàn lưu lịch sử xử lý và chỉ công khai nội dung đã duyệt.

Quản trị viên quản lý danh sách sản phẩm và nội dung bị cấm, danh mục hạn chế, từ khóa cảnh báo và quy tắc kiểm duyệt. Trong P1, AI hỗ trợ phát hiện dấu hiệu vi phạm để kiểm duyệt viên xem xét.

### Vi phạm và chất lượng người bán (101–105)

Trong P0, sàn xử lý từng vụ việc, ghi nhận mức độ, bằng chứng, giải trình của người bán và lịch sử quyết định. Trong P1, sàn bổ sung điểm vi phạm và cảnh báo tích lũy.

| Mức độ | Ví dụ | Biện pháp xử lý |
| --- | --- | --- |
| Nhẹ | Thiếu thông tin hoặc hình ảnh chưa đạt yêu cầu | Nhắc nhở và yêu cầu chỉnh sửa. |
| Trung bình | Thường xuyên xác nhận trễ hoặc khai báo tồn kho thiếu chính xác | Cảnh báo, yêu cầu khắc phục và hạn chế đăng sản phẩm khi cần. |
| Nghiêm trọng | Cố ý khai sai nguồn gốc hoặc dùng chứng nhận không hợp lệ | Tạm ẩn sản phẩm, đình chỉ quyền bán để xác minh. |
| Đặc biệt nghiêm trọng | Giả mạo hồ sơ, gian lận có tổ chức hoặc sự cố an toàn sản phẩm | Khóa hoạt động liên quan, cách ly hàng, điều tra và xem xét chấm dứt quyền bán. |

Gian hàng bị đình chỉ ngừng nhận đơn mới. Quản trị viên rà từng đơn đang xử lý để quyết định tiếp tục, hủy hoặc hoàn tiền theo nguyên nhân đình chỉ. Nếu có sự cố an toàn, áp dụng quy trình cách ly và thu hồi lô. Người có thẩm quyền phải xem xét và ghi nhận bằng chứng, lý do trước khi đình chỉ dài hạn hoặc khóa vĩnh viễn.

Chỉ số uy tín sử dụng hạn bàn giao tính từ khi người bán xác nhận đơn. Quy tắc hiển thị nhãn “Gian hàng mới” và tình trạng “Chưa đủ dữ liệu” được áp dụng riêng cho từng gian hàng.

### Báo cáo, thông báo và cấu hình (106–110)

P0 hỗ trợ xuất Excel và PDF theo phạm vi dữ liệu được phép xem. P1 bổ sung CSV, báo cáo tùy chỉnh và gửi báo cáo định kỳ. Báo cáo HTX dùng dữ liệu lô để biểu diễn sản lượng cung ứng, số lượng bán, doanh thu, mặt hàng đóng góp và hiệu quả của từng thành viên bằng biểu đồ.

| STT | Báo cáo | Người được xem trong phạm vi được cấp quyền |
| ---: | --- | --- |
| 1 | Tổng quan hoạt động toàn sàn | Admin |
| 2 | Doanh thu và hoa hồng | Admin, nhân viên tài chính |
| 3 | Đơn hàng và tỷ lệ chuyển đổi | Admin, người bán |
| 4 | Đối soát và chi trả | Nhân viên tài chính, người bán |
| 5 | Tồn kho và hạn sử dụng | Người bán, nhân viên kho |
| 6 | Hiệu quả kinh doanh từng HTX | Admin, quản lý HTX |
| 7 | Sản lượng và doanh thu thành viên | Quản lý HTX có quyền tài chính |
| 8 | Tình trạng chứng nhận OCOP | Admin, kiểm duyệt viên |
| 9 | Phân bố sản phẩm theo địa phương | Admin |
| 10 | Truy xuất và thu hồi lô hàng | Admin, người bán |
| 11 | Hiệu quả vận chuyển | Admin, người bán |
| 12 | Khiếu nại, đổi trả và hoàn tiền | Admin, nhân viên CSKH |
| 13 | Vi phạm và chất lượng gian hàng | Admin, kiểm duyệt viên |
| 14 | Hiệu quả chương trình khuyến mãi (P1) | Admin, người được cấp quyền marketing |
| 15 | Nhật ký hoạt động quản trị | Admin, Super Admin |

Trung tâm thông báo và cảnh báo trong P0 phân loại theo nghiệp vụ, mức độ ưu tiên, trạng thái đã đọc và người chịu trách nhiệm. Quản trị viên có thể cấu hình hoa hồng, thời hạn xác nhận, phí vận chuyển, thời hạn giữ tồn, ngưỡng cảnh báo, chính sách đổi trả, giới hạn giao hàng và thời hạn kiểm duyệt.

Sàn lưu lịch sử thay đổi cấu hình cùng nhật ký thao tác quản trị. Báo cáo nhật ký cho phép đối chiếu người thực hiện, vai trò, thời điểm, đối tượng, dữ liệu trước và sau thay đổi, lý do và kết quả. Trong P1, sàn bổ sung cảnh báo hành vi bất thường.

## Marketing, ưu đãi, mua sỉ và AI

### Quảng bá đặc sản và HTX (111–115)

Trong P0, quản trị viên tuyển chọn bộ sưu tập sản phẩm. Sàn đăng bài giới thiệu HTX, đặc sản, vùng nguyên liệu và văn hóa địa phương. Khách có thể sao chép liên kết, chia sẻ sản phẩm qua Facebook, Zalo hoặc quét mã QR dẫn đến trang sản phẩm. Mã QR truy xuất trên lô hàng dẫn đến hồ sơ của chính lô đó.

Trong P1, sàn và người bán tạo chương trình khuyến mãi trong phạm vi quản lý của mình. Sàn có thể yêu cầu kiểm duyệt trước khi công khai. Hệ thống quản trị nội dung hỗ trợ tổ chức chiến dịch theo địa phương, lễ hội, mùa thu hoạch và sự kiện OCOP, theo dõi nguồn truy cập và hiệu quả từng chiến dịch.

Người bán có thể mua quảng cáo sản phẩm, banner hoặc vị trí gian hàng nổi bật. Các vị trí quảng cáo hiển thị nhãn “Được tài trợ”.

### Voucher, Flash Sale và combo trong P1 (116–120)

Sàn hỗ trợ mã giảm theo phần trăm, số tiền cố định, hỗ trợ vận chuyển, ưu đãi người dùng mới và mã riêng của gian hàng. Trong một lần đặt hàng, người mua được dùng tối đa một mã của sàn, một mã của mỗi gian hàng đủ điều kiện và một mã vận chuyển. Khi cùng một gian hàng phát sinh nhiều đơn, giới hạn mã của gian hàng vẫn tính trên cả lần đặt hàng.

Sàn lưu nguồn tài trợ và phần chi phí của từng bên trên mỗi đơn. Sàn, người bán hoặc cả hai bên có thể tài trợ ưu đãi theo tỷ lệ đã thống nhất. Sàn phân bổ khoản giảm giá hàng hóa cho từng dòng hàng đủ điều kiện theo tỷ trọng giá trị, đồng thời ghi riêng khoản hỗ trợ vận chuyển.

Khi hủy đơn hoặc hoàn một phần, sàn căn cứ vào số tiền khách thực trả cho phần hàng liên quan sau khi phân bổ ưu đãi. Sàn chỉ khôi phục voucher còn hiệu lực và đủ điều kiện, mỗi lượt sử dụng được khôi phục tối đa một lần.

**Ví dụ tính tiền và hoa hồng** với mức 3% đã chọn cho đồ án.

| Khoản mục | Số tiền |
| --- | ---: |
| Tiền hàng | 500.000 đ |
| Giảm giá do người bán tài trợ | −50.000 đ |
| Giảm giá do sàn tài trợ | −30.000 đ |
| Phí vận chuyển | 35.000 đ |
| Hỗ trợ vận chuyển | −20.000 đ |
| Khách thanh toán | 435.000 đ |
| Cơ sở tính hoa hồng | 450.000 đ |
| Hoa hồng sàn | 13.500 đ |

Cơ sở tính hoa hồng là tiền hàng thực bán sau khi trừ phần giảm giá hàng hóa do người bán tài trợ. Khoản sàn tài trợ được giữ trong cơ sở tính hoa hồng. Phí giao hàng và phần hỗ trợ vận chuyển được tính riêng.

Flash Sale giới hạn thời gian, số lượng và lượt mua. Khi tạo combo quà tặng, sàn ưu tiên sản phẩm cùng gian hàng có thể đóng gói và vận chuyển chung.

### Khách hàng thân thiết và thông báo (121–124)

Trong P0, sàn gửi thông báo nghiệp vụ. Trong P1, người mua có thể chọn nhận email và thông báo về sản phẩm yêu thích giảm giá, mùa vụ mới hoặc sản phẩm có hàng trở lại.

Sàn cộng điểm sau khi đơn hoàn thành. Tỷ lệ mặc định là 1 điểm cho mỗi 10.000 đồng tiền hàng khách thực trả và có thể cấu hình. Khách có thể xem lịch sử, hạn sử dụng của điểm và đổi điểm lấy voucher, ưu đãi vận chuyển hoặc quà tặng. Sàn phân hạng Thành viên, Bạc, Vàng và Kim cương theo tổng chi tiêu hợp lệ trong 12 tháng gần nhất.

### Mua sỉ và báo giá trong P1 (125–128)

Doanh nghiệp, tổ chức, nhà hàng, đại lý và cá nhân có nhu cầu mua số lượng lớn có thể gửi yêu cầu báo giá. Sàn xác minh thông tin phù hợp của người mua trước khi giao dịch. Đại lý tham gia với tư cách người mua sỉ. Điều kiện mở gian hàng vẫn áp dụng theo chính sách dành cho đơn vị sản xuất.

1. Người bán thiết lập số lượng đặt tối thiểu (MOQ), giá theo số lượng và điều kiện cung ứng.
2. Người mua gửi yêu cầu báo giá (RFQ). Người bán kiểm tra khả năng cung ứng và gửi báo giá có thời hạn.
3. Hai bên thương lượng. Sàn lưu các phiên bản báo giá và thời hạn hiệu lực. Người mua có thể từ chối để kết thúc yêu cầu hoặc chấp nhận phiên bản hiện hành còn hiệu lực để tạo đơn B2B.
4. Hai bên thỏa thuận tỷ lệ đặt cọc và lịch giao. Với đơn giao nhiều đợt, sàn ghi nhận khối lượng đã xác nhận sau từng đợt và số tiền còn phải thanh toán.
5. Sau khi hoàn tất giao nhận và thanh toán phần còn lại, hai bên đối soát và hoàn thành đơn.

### Ứng dụng AI (129–130)

Trong P0, sàn chuẩn hóa dữ liệu sản phẩm, chính sách và câu hỏi thường gặp. Trong P1, các tính năng AI sử dụng dữ liệu đã được sàn xác minh theo phạm vi người dùng được phép truy cập.

| Người sử dụng | Tác vụ hỗ trợ trong P1 |
| --- | --- |
| Khách hàng | Chatbot tìm sản phẩm, tư vấn đặc sản theo vùng và nhu cầu, giải đáp chính sách, tìm kiếm bằng ngôn ngữ tự nhiên và gợi ý sản phẩm. |
| Người bán và HTX | Soạn mô tả sản phẩm, phân tích đánh giá và phản hồi, dự báo nhu cầu theo mùa vụ khi có đủ dữ liệu. |
| Kiểm duyệt viên và quản trị viên | Phát hiện dấu hiệu trùng lặp sản phẩm hoặc vi phạm nội dung để người có thẩm quyền xem xét. |

Cơ quan có thẩm quyền quyết định công nhận OCOP. Người phụ trách trên sàn xác minh hồ sơ và quyết định việc hiển thị huy hiệu, duyệt hồ sơ, khóa tài khoản, thu hồi sản phẩm và giải quyết tranh chấp theo thẩm quyền.

## Quyết định về lộ trình

Thiết kế kiến trúc cho cả mua lẻ (B2C) và mua sỉ (B2B) ngay từ đầu. Triển khai hoàn chỉnh P0 trước khi phát triển P1.

Các quyết định 131–150 về công nghệ, ranh giới mô-đun, kiểm thử và triển khai được ghi trong [Kiến trúc hệ thống](kien-truc-he-thong.md).

Các quyết định 151–170 về nhận diện Miền Việt, giao diện, dữ liệu mẫu và mười chặng triển khai được ghi trong [Thiết kế và kế hoạch trình diễn P0](thiet-ke-va-ke-hoach-trien-khai.md).

| Giai đoạn | Phạm vi đã chọn |
| --- | --- |
| P0 · MVP | Giao diện sáng ưu tiên điện thoại, dùng chung hệ thống thiết kế cho khu mua sắm, trung tâm người bán và HTX, khu quản trị. Hỗ trợ mua lại, lưu nháp và xem trước sản phẩm. |
| P0 · MVP | Đăng nhập bằng email và mật khẩu hoặc Google, xác minh email cho tài khoản dùng mật khẩu, OTP mô phỏng khi đặt lần đầu, quản lý mật khẩu, đăng xuất mọi thiết bị và lưu nhiều địa chỉ. |
| P0 · MVP | Phân quyền theo 12 vai trò và phạm vi gian hàng, HTX. Mời nhân viên, giới hạn quyền xem doanh thu và lưu nhật ký thao tác. |
| P0 · MVP | Xét duyệt hồ sơ theo bốn loại chủ thể, một gian hàng chính thức mỗi chủ thể, duyệt lại phần thông tin nhạy cảm thay đổi. |
| P0 · MVP | Trang HTX công khai, tài khoản người sản xuất, nhập hộ có xác nhận và thống kê sản lượng, số lượng bán, doanh thu theo thành viên dựa trên lô. |
| P0 · MVP | Kiểm tra điều kiện cùng tỉnh, thành phố theo nơi sản xuất thực tế và giới hạn mỗi người sản xuất ở một liên kết thành viên HTX còn hiệu lực. |
| P0 · MVP | HTX và thành viên xác nhận hai chiều cho tư cách thành viên và riêng từng sản phẩm bán qua HTX. HTX quản lý danh sách thành viên và sản phẩm liên kết. Sàn lưu lịch sử tham gia và rời HTX. Quản trị viên có quyền kiểm tra hồ sơ và giải quyết tranh chấp. |
| P0 · MVP | Gian hàng và thông tin liên hệ của người bán, đăng sản phẩm, kiểm duyệt nguồn gốc, quản lý lô và truy xuất bằng mã QR. |
| P0 · MVP | Danh mục tối đa ba cấp, thẻ phân loại, biến thể theo SKU, trạng thái mùa vụ và khám phá theo vùng, OCOP, HTX. |
| P0 · MVP | Tìm kiếm tiếng Việt có dấu hoặc không dấu, gợi ý, bộ lọc, sắp xếp và kết quả theo sản phẩm, gian hàng, HTX. |
| P0 · MVP | Trang sản phẩm, thư viện ảnh, mua ngay, yêu thích, theo dõi, hỏi đáp công khai, đánh giá sau mua và các chỉ số uy tín. |
| P0 · MVP | Hàng bảo quản ở điều kiện thông thường và nông sản tươi giới hạn vùng giao. Quản lý bảo quản, đóng gói, hạn sử dụng nếu có, phạm vi giao và đổi trả theo nhóm sản phẩm. |
| P0 · MVP | Người bán thiết lập vùng giao và thời gian giao tối đa cho từng loại nông sản tươi. Sàn kiểm tra tuyến mô phỏng, thời gian bảo quản và hạn sử dụng từng lô, đồng thời báo lý do khi không thể giao. |
| P0 · MVP | Xác minh hồ sơ OCOP, hiển thị huy hiệu, hạng sao và thời hạn chứng nhận. Người mua lọc theo địa phương và hạng sao. |
| P0 · MVP | Cảnh báo trước hạn 90, 30 và 7 ngày, xử lý chứng nhận hết hiệu lực, quản lý hồ sơ gia hạn và lịch sử chứng nhận, duyệt mở bán lại và khôi phục huy hiệu. |
| P0 · MVP | Xử lý đơn đã đặt theo tình trạng giao hàng khi chứng nhận hết hạn. Chuyển quản trị viên kiểm tra khi chứng nhận bị thu hồi do vi phạm và kích hoạt thu hồi lô khi xảy ra sự cố an toàn sản phẩm. |
| P0 · MVP | Giỏ nhiều gian hàng, xác nhận đặt hàng một lần và tách đơn theo gian hàng và điều kiện giao của mặt hàng. Từng đơn có phí vận chuyển, giao hàng, truy xuất và hậu mãi riêng, gồm đánh giá, khiếu nại, đổi trả và thu hồi theo lô. |
| P0 · MVP | Giữ sản phẩm chưa thể giao trong giỏ và nêu lý do. Tính lại phí vận chuyển và tổng tiền để người mua xác nhận các mặt hàng đủ điều kiện. |
| P0 · MVP | Thanh toán trực tuyến chung cho tất cả các đơn hoặc chọn riêng COD, VietQR hay VNPAY Sandbox cho từng đơn trong cùng lần đặt hàng. COD luôn thu riêng khi giao từng đơn. |
| P0 · MVP | Giữ tồn khi xác nhận đặt hàng. VietQR và VNPAY Sandbox có thời hạn chờ thanh toán mặc định 15 phút, COD chờ người bán xác nhận. Tự động giải phóng hàng khi hết hạn giữ hoặc hủy đơn trước khi bàn giao cho bên vận chuyển. |
| P0 · MVP | Nhắc người bán xác nhận đơn theo nhóm hàng, tự động hủy khi hết hạn và thống kê tỷ lệ xác nhận đúng hạn. Thời hạn mặc định là 6 giờ với nông sản tươi và 24 giờ với hàng thông thường. |
| P0 · MVP | Một kho mỗi gian hàng, nhập và điều chỉnh tồn có phân quyền, xuất theo FEFO, cảnh báo tồn thấp và cận hạn, bán hàng cận hạn có điều kiện. Nhật ký sản xuất, QR công khai theo lô, cách ly và thu hồi. |
| P0 · MVP | Giao tiêu chuẩn hoặc giao nhanh theo điều kiện tuyến. Bảng giá mô phỏng theo vùng, khối lượng và loại hàng. Theo dõi vận đơn, thu hộ, giao lại và hoàn hàng. |
| P0 · MVP | Khách đổi địa chỉ trước khi người bán xác nhận và tự hủy đơn đến trước khi bàn giao cho bên vận chuyển. Đổi trả một phần, xử lý khiếu nại và mô phỏng hoàn tiền. |
| P0 · MVP | Tách hàng tươi và hàng thông thường của cùng gian hàng thành các đơn riêng. Mỗi đơn có hạn xác nhận, vận đơn, khoản thu COD và thời điểm hoàn thành độc lập. |
| P0 · MVP | Người mua có thể chọn “Đã nhận hàng” ngay khi nhận đủ hàng. Sàn nhắc sau 24 giờ và tự động hoàn thành đơn sau 72 giờ kể từ khi giao đủ nếu không có khiếu nại đang xử lý. |
| P0 · MVP | Mô phỏng phân bổ tiền theo đơn, tính hoa hồng và các khoản điều chỉnh. Tự động đối soát và mô phỏng chi trả cho từng người bán vào thứ Hai hằng tuần. |
| P0 · MVP | Trang doanh thu cho người bán, lịch sử đối soát và chi trả, xuất báo cáo theo kỳ. |
| P0 · MVP | Dashboard theo vai trò, so sánh kỳ, thống kê theo địa phương, báo cáo Excel và PDF, trung tâm thông báo và nhật ký quản trị. |
| P0 · MVP | Hàng chờ kiểm duyệt có thời hạn, xét duyệt lại và giải trình, quản lý vi phạm từng vụ việc và cấu hình quy tắc vận hành. |
| P0 · MVP | Bộ sưu tập tuyển chọn, bài viết về đặc sản và HTX, chia sẻ qua liên kết, Facebook, Zalo và QR sản phẩm. Chuẩn hóa dữ liệu sản phẩm, chính sách và câu hỏi thường gặp. |
| P0 · MVP | Miễn phí đăng ký gian hàng và đăng sản phẩm. Quản trị viên quản lý tỷ lệ hoa hồng chung, mặc định 3% tiền hàng thực bán. |
| P0 · MVP | Phân quyền, kiểm duyệt và thống kê hoạt động của sàn. Khi thành viên đăng bán riêng, hệ thống đối chiếu người sản xuất, giống nguyên liệu, thành phần và phương pháp chế biến với các hồ sơ có liên kết còn hiệu lực với HTX. Nếu nghi trùng, hệ thống cảnh báo để quản trị viên xem xét và quyết định. |
| P0 · MVP | Hai bên thống nhất việc rút sản phẩm và cách xử lý hàng tồn, đơn đang thực hiện. Sàn lưu lịch sử liên kết sản phẩm. |
| P1 · Mở rộng | Giao diện tối, ưu tiên khu quản trị. |
| P1 · Mở rộng | Đăng nhập bằng OTP điện thoại hoặc Zalo, tra cứu lịch sử đăng nhập và quản lý từng thiết bị. |
| P1 · Mở rộng | Phân quyền nhân viên tại nhiều gian hàng, hỗ trợ chi nhánh khi cần, phân chia doanh thu và quản lý công nợ theo thỏa thuận với thành viên HTX. |
| P1 · Mở rộng | Quản lý vùng nguyên liệu đã xác minh của HTX để xét liên kết liên tỉnh. |
| P1 · Mở rộng | Bản đồ đặc sản tương tác, bộ lọc theo chủ thể sản xuất và thời hạn chứng nhận, theo dõi nội bộ tiến độ hoàn thiện hồ sơ OCOP. |
| P1 · Mở rộng | Đặt trước theo mùa vụ, sửa lỗi chính tả, tìm kiếm theo ngữ nghĩa, so sánh tối đa bốn sản phẩm, video sản phẩm và trò chuyện riêng. |
| P1 · Mở rộng | Video đánh giá, huy hiệu uy tín và xếp hạng gian hàng theo tiêu chí công khai. |
| P1 · Mở rộng | Quản lý thời gian chuyển tiếp, biên bản xác nhận và tranh chấp khi rút sản phẩm khỏi HTX. |
| P1 · Mở rộng | Quản lý thỏa thuận hợp tác giữa HTX và thành viên theo từng sản phẩm, gồm thời hạn, sản lượng cam kết, giá cung ứng và điều kiện chấm dứt. |
| P1 · Mở rộng | Chọn gian hàng muốn mua trước khi tạo đơn, giữ các mặt hàng còn lại trong giỏ và áp dụng mã giảm giá. |
| P1 · Mở rộng | Gợi ý đổi địa chỉ nhận, tìm sản phẩm tương tự từ HTX gần hơn và cho phép đăng ký nhận thông báo khi có thể giao trở lại. |
| P1 · Mở rộng | Cho phép gộp các đơn dùng cùng phương thức trực tuyến thành một giao dịch. Bổ sung MoMo, ZaloPay và thẻ ngân hàng qua đối tác thanh toán. |
| P1 · Mở rộng | Quản lý nhiều kho, điều chuyển hàng, nhật ký sản xuất theo ngành và định danh từng đơn vị sản phẩm khi cần. |
| P1 · Mở rộng | Tích hợp API và cho phép chọn đối tác vận chuyển, hỗ trợ HTX tự giao hàng tại địa phương và tài trợ phí giao hàng. Tích hợp hoàn tiền qua đối tác thanh toán. |
| P1 · Mở rộng | Tối ưu chi phí tách đơn theo điều kiện bảo quản, thời gian giao và khả năng đóng gói chung. |
| P1 · Mở rộng | Hỗ trợ hàng cần bảo quản lạnh hoặc đông lạnh trên các tuyến đáp ứng điều kiện vận chuyển của sản phẩm. |
| P1 · Mở rộng | Tích hợp đối tác thanh toán để phân bổ doanh thu, khấu trừ hoa hồng, đối soát và chi trả cho từng người bán vào thứ Hai hằng tuần. |
| P1 · Mở rộng | Dịch vụ quảng cáo và gian hàng nâng cao tùy chọn, chương trình hỗ trợ HTX. |
| P1 · Mở rộng | Chiến dịch theo vùng và mùa vụ, nội dung tài trợ, đo hiệu quả, voucher và ngân sách, Flash Sale, combo, tích điểm, phân hạng và thông báo theo lựa chọn. |
| P1 · Mở rộng | Mua sỉ theo MOQ và giá bậc thang, báo giá có phiên bản, thương lượng, đặt cọc, giao nhiều đợt và theo dõi thanh toán còn lại. |
| P1 · Mở rộng | Chatbot, tìm kiếm và gợi ý đặc sản, hỗ trợ soạn nội dung, phân tích phản hồi và dự báo nhu cầu theo mùa vụ khi có đủ dữ liệu. |
| P1 · Mở rộng | Bổ sung AI phân tích hình ảnh, tên và mô tả sản phẩm để phát hiện thêm các trường hợp nghi trùng. Quản trị viên vẫn quyết định sau khi xem xét cảnh báo. |
| P1 · Mở rộng | Dashboard vận hành theo thời gian thực, bản đồ thống kê, xuất CSV, tùy chỉnh và gửi báo cáo định kỳ. |
| P1 · Mở rộng | AI hỗ trợ kiểm duyệt vi phạm, điểm vi phạm tích lũy và cảnh báo hành vi bất thường. |

Bản demo P0 theo [kịch bản từ đăng ký HTX đến đối soát và năm ngoại lệ](thiet-ke-va-ke-hoach-trien-khai.md#kịch-bản-trình-diễn-p0). Khi đề xuất trong [tài liệu khảo sát](khao-sat-ocop/04-khoang-trong-va-de-xuat-do-an.md) khác với quy tắc đã chốt, áp dụng phạm vi MVP ở đây.
