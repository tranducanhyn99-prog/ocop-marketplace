# Miền Việt · Đặc tả và phân công P0

[Trang dự án](README.md) · [Issue cha #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1) · [Nhật ký A](TV/A.md) · [Nhật ký B](TV/B.md)

## Phạm vi nghiệm thu

P0 cần trình diễn được một giao dịch từ lúc HTX nộp hồ sơ đến khi đối chiếu tiền hàng của từng thành viên. Nhóm sử dụng dữ liệu giả lập và có thể khôi phục môi trường demo để chạy lại.

| Nghiệp vụ | Điều kiện cần giữ |
| --- | --- |
| Người bán và HTX | Chỉ HTX và đơn vị trực tiếp sản xuất đủ điều kiện được bán. Mỗi người sản xuất có tối đa một liên kết HTX còn hiệu lực, cùng tỉnh hoặc thành phố với nơi sản xuất thực tế. Hai bên xác nhận tư cách thành viên và từng sản phẩm riêng biệt. |
| Sản phẩm và OCOP | Sản phẩm địa phương đã duyệt có thể bán khi chưa có OCOP. Huy hiệu chỉ hiện khi chứng nhận đúng chủ thể, đúng sản phẩm và còn hiệu lực. Hiển thị riêng điểm đánh giá của khách. |
| Kho và truy xuất | Mỗi gian hàng có một kho. Quản lý tồn theo SKU và lô, ưu tiên lô đủ điều kiện hết hạn sớm nhất. QR công khai đúng lô, bảo vệ hồ sơ riêng tư và thông tin đơn hàng. |
| Đặt và thanh toán | Kiểm tra vùng giao, bảo quản và hạn dùng. Tách theo gian hàng và điều kiện giao, luôn tách hàng tươi khỏi hàng thường. Cho trả chung trực tuyến hoặc chọn riêng COD, VietQR, VNPAY Sandbox. Thu COD từng đơn. |
| Giao và hủy | Khách tự đổi địa chỉ trước khi người bán xác nhận. Khách được tự hủy đến trước lúc bên vận chuyển thực nhận hàng, kể cả đã đóng gói hoặc có mã vận đơn. |
| Hậu mãi và tài chính | Hỗ trợ đổi trả một phần. Đơn đang có khiếu nại được tạm dừng tự hoàn thành, đối soát và chi trả. Hoa hồng mặc định 3% tiền hàng thực bán, loại phí giao. Đối soát theo người bán vào thứ Hai. |

Xem [quy tắc nghiệp vụ đầy đủ](docs/pham-vi-mvp.md) và [kiến trúc đã chọn](docs/kien-truc-he-thong.md). Mua sỉ, chuỗi lạnh, nhiều kho, tích hợp dòng tiền thật, chương trình khuyến mãi và AI thuộc P1.

## Quy tắc làm việc

### Nhận việc và phối hợp

1. **Một ticket có một người phụ trách và một người review.** A và B là ký hiệu thành viên. Mỗi người phụ trách cả giao diện, API, dữ liệu và kiểm thử liên quan đến tính năng của mình. A review việc của B và ngược lại.
2. **Kiểm tra phụ thuộc trước khi bắt đầu.** Xem mục **Blocked by** của Issue con. Khi các việc chặn đã đóng, tự gán tài khoản GitHub và ghi nhận trong nhật ký. Mỗi người tập trung một ticket triển khai tại một thời điểm. Có thể review hoặc chuẩn bị dữ liệu cho đồng đội khi đang chờ.
3. **Thống nhất phần giao nhau trước khi viết mã.** Chốt hợp đồng OpenAPI, mẫu dữ liệu và trạng thái lỗi nếu hai ticket dùng chung luồng. Khi cùng thay đổi cơ sở dữ liệu, thống nhất thứ tự migration Drizzle. Tra [từ điển nghiệp vụ](GLOSSARY.md) và [ADR](docs/adr/) khi đặt tên hoặc thay đổi kiến trúc.
4. **Bàn giao có dấu vết.** Nếu đổi người phụ trách, hai bên thống nhất trên Issue, cập nhật phân công tại đây và ghi lần bàn giao trong cả hai nhật ký. Giữ lại lịch sử công việc đã thực hiện.

### Nhánh, kiểm thử và review

- Đồng bộ `dev` với `origin/dev` trước khi nhận việc. Tạo nhánh cho mỗi ticket từ `dev` theo mẫu `feature/tNN-mo-ta-ngan`, ví dụ `feature/t07-dang-ky-email`. Chỉ đưa thay đổi liên quan vào commit. Loại trừ khóa bí mật, tệp cấu hình cá nhân, hồ sơ thật và tài liệu học phần ngoài dự án.
- Với tính năng có mã nguồn, viết kiểm thử cho hành vi mong đợi trước khi triển khai, thêm tình huống lỗi hoặc vượt quyền phù hợp. Kiểm tra giao dịch với PostgreSQL khi cần. Với thiết kế, cung cấp nguyên mẫu và cách kiểm tra theo tiêu chí của Issue.
- Mở pull request dạng nháp vào `dev` và dùng [mẫu mô tả pull request](#mô-tả-pull-request).
- Người review chạy lại luồng chính và ít nhất một ngoại lệ phù hợp, đối chiếu quyền truy cập và dữ liệu bị ảnh hưởng. Ghi nhận xét trên pull request hoặc Issue đối với nguyên mẫu. Tác giả xử lý phản hồi trước khi hợp nhất.
- Đích push mã nguồn và tài liệu là `origin/dev`. Kiểm tra nhánh hiện tại và nhánh đích trước khi push. Nếu đồng đội vừa cập nhật `dev`, đồng bộ và kiểm thử lại trước khi đẩy tiếp.
- **Chỉ merge từ `dev` vào `main`.** Sau khi kiểm tra bản tích hợp, mở pull request với nhánh nguồn `dev` và nhánh đích `main` trong cùng repository để review. Không push trực tiếp lên `main` hoặc merge nhánh ticket vào `main`.
- **Ngoại lệ của chủ repo.** Khi chính tài khoản `tranducanhyn99-prog` thực hiện merge PR `dev` → `main`, có thể bỏ qua yêu cầu người thứ hai phê duyệt. Khi người khác merge, vẫn cần ít nhất một phê duyệt độc lập dù chủ repo là người mở PR. Kiểm tra nguồn và CI phải đạt. Quy trình review ticket vào `dev` giữ nguyên.
- Khi thay đổi phạm vi, ghi quyết định trên Issue liên quan và cập nhật tài liệu nghiệp vụ tương ứng. Cuối phase, hai người đổi vai để trình diễn kết quả.

### Mô tả pull request

- **Tiêu đề** nêu kết quả của thay đổi. Với PR theo ticket, đặt mã ticket ở đầu, ví dụ `[T07] Đăng ký tài khoản bằng email`.
- **Issue liên quan** ghi đúng số Issue con bằng `Refs #<số Issue>` và kèm mã ticket khi có. Ví dụ T07 dùng `Refs #8`. Khi chưa có Issue, ghi lý do mở PR trong phần tóm tắt. Không dùng từ khóa đóng Issue cha #1.
- **Tóm tắt** nêu vì sao cần thay đổi và hành vi mới mà người dùng hoặc hệ thống có thể quan sát. Với PR `dev` → `main`, tóm tắt phạm vi phát hành và liên kết các PR hoặc Issue chính.
- **Cách kiểm thử** ghi lệnh hoặc các bước thao tác, kết quả thực tế và bước chưa chạy kèm lý do. Có thể đính kèm liên kết CI. Với giao diện, thêm ảnh, video hoặc liên kết bản xem trước và thao tác cần xem.
- **Lưu ý review** ghi điểm cần xem kỹ, giới hạn còn lại và bước áp dụng migration, cấu hình hoặc dữ liệu mẫu nếu có. Bỏ mục này khi không có lưu ý.

Dùng mẫu Markdown sau và cập nhật mô tả khi phạm vi hoặc kết quả kiểm thử thay đổi.

```markdown
## Issue liên quan

Refs #<số Issue con>

## Tóm tắt

- <Lý do và thay đổi chính>

## Cách kiểm thử

- <Lệnh hoặc bước thao tác và kết quả thực tế>

## Lưu ý review

- <Điểm cần xem kỹ hoặc bước áp dụng nếu có>
```

### Ghi tiến độ

| Nơi ghi | Nội dung |
| --- | --- |
| `SPEC.md` | Phạm vi, phase, phân công, phụ thuộc và tiêu chuẩn nghiệm thu. |
| GitHub Issues | Tiêu chí chi tiết, người nhận, việc chặn, quyết định và trạng thái đóng hoặc mở. |
| [TV/A.md](TV/A.md) và [TV/B.md](TV/B.md) | Trạng thái từng ticket, nhật ký làm việc, review, bằng chứng, vướng mắc và bước tiếp theo của từng người. |

Mỗi người cập nhật tệp của mình khi nhận việc, kết thúc phiên làm việc, gặp vướng mắc, gửi hoặc nhận review và hoàn tất. Sửa trạng thái trong bảng cá nhân và thêm một dòng có ngày vào cuối nhật ký. Khi review cho bạn cùng nhóm, ghi mã ticket được review trong nhật ký của mình, giữ nguyên người sở hữu ticket. Các tệp Markdown được cập nhật thủ công.

| Trạng thái | Khi sử dụng |
| --- | --- |
| Chờ phụ thuộc | Còn ít nhất một Issue chặn chưa đóng. |
| Sẵn sàng | Đã hết phụ thuộc, chưa bắt đầu. |
| Đang làm | Thành viên đã nhận và bắt đầu thực hiện. |
| Bị chặn | Phát sinh trở ngại. Ghi rõ vướng mắc, người có thể hỗ trợ và điều kiện tiếp tục. |
| Chờ review | Đã gửi kết quả và cách kiểm tra. Nếu cần sửa, chuyển lại Đang làm. |
| Hoàn tất | Đã đạt tiêu chí hoàn thành và đóng đúng Issue con. |

### Điều kiện hoàn thành ticket

- [ ] Các tiêu chí trên Issue đã được kiểm tra và có bằng chứng.
- [ ] Kiểm thử phù hợp và CI đã đạt khi có quy trình CI. Với nguyên mẫu, có kết quả đối chiếu màn hình và luồng thao tác.
- [ ] Thành viên còn lại đã review và các vấn đề cần sửa đã được xử lý.
- [ ] Mã nguồn hoặc tài liệu đã hợp nhất, hoặc nguyên mẫu đã được nghiệm thu và liên kết trên Issue.
- [ ] Ghi kết quả trên Issue con, đóng Issue và cập nhật nhật ký cá nhân. Kiểm tra ticket tiếp theo vừa đủ điều kiện để bắt đầu.

## Phân công 10 phase

Có **68 ticket**, mỗi thành viên phụ trách **34**. Mã T là mã nội bộ, số sau dấu # là số Issue thật. Bấm mã để xem tiêu chí chi tiết. Mỗi phase có một kết quả chung để hai người cùng kiểm tra.

Các phase là mốc nghiệm thu. Hai người có thể nhận việc thuộc phase khác khi đã đủ điều kiện. Xem [36 lượt phối hợp đề xuất](docs/ke-hoach-p0-hai-thanh-vien.md#thứ-tự-ghép-việc-đề-xuất) để tránh chờ nhau.

| Phase | A phụ trách | B phụ trách | Tổng |
| --- | --- | --- | ---: |
| [01 · Nền tảng và hệ thống thiết kế](#phase-01) | T01, T02, T04 | T03, T05, T06 | 6 |
| [02 · Tài khoản và phân quyền](#phase-02) | T07, T09, T11 | T08, T10, T12 | 6 |
| [03 · Gian hàng và HTX](#phase-03) | T13, T15, T17 | T14, T16, T18 | 6 |
| [04 · Danh mục, sản phẩm và OCOP](#phase-04) | T19, T22, T24 | T20, T21, T23 | 6 |
| [05 · Kho và truy xuất](#phase-05) | T26, T27, T29 | T25, T28, T30 | 6 |
| [06 · Khám phá và tương tác](#phase-06) | T31, T33, T35 | T32, T34, T36 | 6 |
| [07 · Đặt hàng và thanh toán](#phase-07) | T37, T39, T41, T43 | T38, T40, T42, T44 | 8 |
| [08 · Giao nhận và hậu mãi](#phase-08) | T45, T47, T49, T51, T53 | T46, T48, T50, T52, T54 | 10 |
| [09 · Tài chính và quản trị](#phase-09) | T55, T57, T59, T61 | T56, T58, T60, T62 | 8 |
| [10 · Nghiệm thu và bàn giao](#phase-10) | T64, T66, T68 | T63, T65, T67 | 6 |

### Phase 01

**Nền tảng và hệ thống thiết kế**

Nhóm có thể dựng trực tiếp bộ thành phần và các màn hình chính bằng mã nguồn hoặc dùng công cụ thiết kế tùy chọn như Stitch. Bản chạy được có thể dùng làm nguyên mẫu để review và tái sử dụng khi tích hợp vào Next.js. A có thể làm T01 và T02 với dữ liệu mẫu trong lúc B triển khai T03. Đến T04, hai người ghép các thành phần đã duyệt với API.

Khởi động bản demo cục bộ, xem ba không gian giao diện và kiểm tra CI. Phase 1 chạy một ứng dụng Next.js bằng npm và PostgreSQL bằng Docker Compose, không cần tài khoản Cloudinary. T03 chứng minh trang kỹ thuật và API đọc dữ liệu kiểm tra; T05 dựng CI; T06 bổ sung seed/reset demo.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T01 · #2](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/2) | A | Thiết kế hệ thống nhận diện Miền Việt | Không |
| [T02 · #3](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/3) | A | Thiết kế nguyên mẫu các màn hình chính | T01 |
| [T03 · #4](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) | B | Khởi tạo ứng dụng và môi trường Docker | Không |
| [T04 · #5](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/5) | A | Xây dựng giao diện nền tảng Miền Việt | T01, T02, T03 |
| [T05 · #6](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/6) | B | Thiết lập kiểm thử tự động và CI | T03 |
| [T06 · #7](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/7) | B | Hoàn thiện môi trường demo ban đầu | T04, T05 |

### Phase 02

**Tài khoản và phân quyền**

Đăng nhập, đổi vai trò, thử truy cập chéo và xác minh thông tin người mua.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T07 · #8](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/8) | A | Đăng ký và đăng nhập bằng email | T04 |
| [T08 · #9](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/9) | B | Kiểm tra quyền theo vai trò và phạm vi | T04 |
| [T09 · #10](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/10) | A | Khôi phục mật khẩu và thu hồi phiên | T07 |
| [T10 · #11](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/11) | B | Chuyển vai trò và ghi nhật ký cấp quyền | T07, T08 |
| [T11 · #12](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/12) | A | Đăng nhập bằng Google | T07 |
| [T12 · #13](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/13) | B | Quản lý địa chỉ và xác minh số điện thoại | T07 |

### Phase 03

**Gian hàng và HTX**

Đưa HTX từ hồ sơ chờ duyệt tới gian hàng có thành viên đã xác nhận.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T13 · #14](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/14) | A | Nộp hồ sơ đăng ký bán hàng | T10 |
| [T14 · #15](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/15) | B | Lập hồ sơ người sản xuất | T10 |
| [T15 · #16](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/16) | A | Duyệt hồ sơ và kích hoạt gian hàng | T13 |
| [T16 · #17](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/17) | B | Xác nhận liên kết thành viên HTX hai chiều | T14, T15 |
| [T17 · #18](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/18) | A | Mời và phân quyền nhân viên gian hàng | T15 |
| [T18 · #19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/19) | B | Công khai gian hàng và câu chuyện HTX | T15 |

### Phase 04

**Danh mục, sản phẩm và OCOP**

Đăng sản phẩm, ngăn bán trùng và phân biệt sản phẩm địa phương với OCOP đã xác minh.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T19 · #20](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/20) | A | Quản lý danh mục và đề xuất ngành hàng | T10 |
| [T20 · #21](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/21) | B | Soạn sản phẩm, biến thể và mùa vụ | T14, T15 |
| [T21 · #22](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/22) | B | Liên kết từng sản phẩm bán qua HTX | T16, T20 |
| [T22 · #23](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/23) | A | Duyệt và công bố sản phẩm địa phương | T19, T20 |
| [T23 · #24](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/24) | B | Ngăn bán trùng giữa thành viên và HTX | T21, T22 |
| [T24 · #25](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/25) | A | Xác minh, gia hạn và gỡ huy hiệu OCOP | T22 |

### Phase 05

**Kho và truy xuất**

Nhập lô, quét QR và cách ly đúng lô mà không ngừng bán lô khác đủ điều kiện.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T25 · #26](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/26) | B | Nhập và điều chỉnh tồn theo lô | T17, T22 |
| [T26 · #27](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/27) | A | Cấu hình vùng giao và mô phỏng phí vận chuyển | T22 |
| [T27 · #28](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/28) | A | Ghi và xác nhận nhật ký sản xuất theo lô | T21, T25 |
| [T28 · #29](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/29) | B | Tính tồn khả dụng, cảnh báo và đề xuất lô FEFO | T25, T26 |
| [T29 · #30](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/30) | A | Quét mã QR công khai theo lô | T24, T27 |
| [T30 · #31](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/31) | B | Cách ly lô và hiển thị cảnh báo thu hồi | T28, T29 |

### Phase 06

**Khám phá và tương tác**

Tìm đặc sản không dấu, lọc vùng và hạng OCOP, chọn SKU từ trang HTX.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T31 · #32](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/32) | A | Xem chi tiết sản phẩm và chọn quy cách | T18, T24, T28 |
| [T32 · #33](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/33) | B | Tìm kiếm tiếng Việt theo ba nhóm kết quả | T18, T22 |
| [T33 · #34](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/34) | A | Lọc, sắp xếp và khám phá theo vùng miền | T24, T28, T32 |
| [T34 · #35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/35) | B | Tuyển chọn bộ sưu tập và chia sẻ sản vật | T18, T22 |
| [T35 · #36](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/36) | A | Yêu thích, theo dõi và hỏi đáp công khai | T31 |
| [T36 · #37](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/37) | B | Hoàn thiện trang chủ và điều hướng mua sắm | T31, T33, T34 |

### Phase 07

**Đặt hàng và thanh toán**

Tách giỏ thành hai đơn, kiểm tra giữ tồn và đối chiếu tiền trả chung hoặc riêng.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T37 · #38](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/38) | A | Giỏ hàng nhiều gian hàng và Mua ngay | T31 |
| [T38 · #39](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/39) | B | Giữ và phân bổ tồn an toàn khi có tranh chấp | T28 |
| [T39 · #40](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/40) | A | Tách đơn dự kiến và tính lại tổng trước khi đặt | T12, T37 |
| [T40 · #41](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41) | B | Xác nhận đặt hàng và lưu từng đơn độc lập | T23, T38, T39 |
| [T41 · #42](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/42) | A | Chọn COD và theo dõi tiền thu riêng từng đơn | T40 |
| [T42 · #43](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/43) | B | Thanh toán trực tuyến và đối chiếu giao dịch mẫu | T40 |
| [T43 · #44](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/44) | A | Kết hợp nhiều phương thức trong cùng lần đặt | T41, T42 |
| [T44 · #45](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/45) | B | Xử lý hết hạn thanh toán và kết quả đến muộn | T42 |

### Phase 08

**Giao nhận và hậu mãi**

Hủy trước bàn giao, giao đủ, truy ngược lô, xử lý khiếu nại và hoàn một phần.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T45 · #46](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/46) | A | Xác nhận đơn và nhắc hạn theo nhóm hàng | T17, T41, T42 |
| [T46 · #47](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/47) | B | Đổi địa chỉ và tự hủy đến lúc bàn giao | T41, T42 |
| [T47 · #48](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/48) | A | Soạn hàng FEFO và bàn giao từng vận đơn | T45, T46 |
| [T48 · #49](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/49) | B | Xử lý đơn khi chứng nhận OCOP hết hiệu lực | T24, T46 |
| [T49 · #50](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/50) | A | Theo dõi vận chuyển, giao lại và thu hộ | T47 |
| [T50 · #51](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/51) | B | Truy ngược đơn và thông báo thu hồi theo lô | T30, T47 |
| [T51 · #52](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/52) | A | Xác nhận nhận đủ, tự hoàn thành và mua lại | T49 |
| [T52 · #53](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53) | B | Đổi trả một phần và xử lý tranh chấp | T49 |
| [T53 · #54](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/54) | A | Đánh giá sau mua và công khai uy tín | T35, T49 |
| [T54 · #55](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/55) | B | Hoàn tiền mô phỏng theo đơn và dòng hàng | T46, T52 |

### Phase 09

**Tài chính và quản trị**

Đối chiếu đóng góp thành viên, chi trả mẫu và kiểm tra 14 báo cáo theo quyền.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T55 · #56](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/56) | A | Xử lý vi phạm và yêu cầu xem xét lại | T15, T22, T24 |
| [T56 · #57](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57) | B | Tính tiền hàng thực bán và hoa hồng | T51, T54 |
| [T57 · #58](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/58) | A | Tập trung thông báo và cấu hình vận hành | T44, T45, T48, T52 |
| [T58 · #59](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/59) | B | Đối soát và mô phỏng chi trả hằng tuần | T56 |
| [T59 · #60](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/60) | A | Dashboard theo vai trò và so sánh kỳ | T49, T53, T56 |
| [T60 · #61](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/61) | B | Đối chiếu đóng góp theo thành viên HTX | T21, T47, T56 |
| [T61 · #62](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/62) | A | Xuất tám báo cáo vận hành và kiểm duyệt, gồm tỷ lệ giao đủ và đặt hàng trên lượt xem | T50, T55, T57, T59 |
| [T62 · #63](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/63) | B | Xuất sáu báo cáo tài chính, HTX, kho và hậu mãi | T58, T60 |

### Phase 10

**Nghiệm thu và bàn giao**

Khôi phục dữ liệu, chạy luồng chính, năm ngoại lệ và tổng duyệt cả hai vai.

| Ticket | Phụ trách | Phần việc | Phụ thuộc trực tiếp |
| --- | :---: | --- | --- |
| [T63 · #64](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/64) | B | Tạo và khôi phục bộ dữ liệu trình diễn đầy đủ | T06, T58, T60 |
| [T64 · #65](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/65) | A | Tự động hóa luồng trình diễn chính bằng Playwright | T36, T43, T58, T60 |
| [T65 · #66](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/66) | B | Kiểm thử tích hợp quyền, thời hạn và giao dịch lặp | T09, T11, T44, T54, T58 |
| [T66 · #67](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/67) | A | Chạy năm ngoại lệ qua giao diện bằng Playwright | T44, T48, T50, T54 |
| [T67 · #68](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/68) | B | Đóng gói và kiểm tra bản demo cục bộ | T63, T65 |
| [T68 · #69](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/69) | A | Tổng duyệt hai người và nghiệm thu P0 | T61, T62, T64, T66, T67 |

## Nghiệm thu bản demo P0

Dùng [kịch bản trình diễn](docs/thiet-ke-va-ke-hoach-trien-khai.md#kịch-bản-trình-diễn-p0) và các tiêu chí trên [Issue #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1). Ghi kết quả tổng duyệt ở T68 và trong nhật ký hai người.

1. Khôi phục dữ liệu mẫu gồm 10 HTX, 5 đơn vị sản xuất độc lập, 80–100 sản phẩm, ít nhất 10 địa phương và 200 đơn hàng. Minh họa đủ 12 vai trò, kể cả khách chưa đăng nhập.
2. Chạy luồng chính từ đăng ký HTX đến đối soát. Kiểm tra hai đơn COD 230.000 đồng và 320.000 đồng, sau đó thử trả chung 550.000 đồng và thanh toán riêng kết hợp.
3. Dùng Playwright chạy lại năm ngoại lệ gồm tranh chấp lượng tồn cuối, hết hạn OCOP, hàng tươi ngoài vùng giao, hủy sau xác nhận trước bàn giao và thu hồi lô.
4. Kiểm tra phân quyền, giao dịch lặp, mốc thời gian, số tiền hoàn và 14 báo cáo Excel/PDF. Mỗi người thử chạy bản demo theo hướng dẫn của người còn lại.
