# Rà soát nghiệm thu Phase 1–9 ngày 2026-12-23

Đã xác minh 43 Issue đóng với lý do hoàn thành trong đợt này, gồm 23 của A và 20 của B. Tổng cộng A đạt 31/34, B đạt 24/34. Chủ dự án miễn review B cho các ticket A trong đợt này. A đã kiểm tra phần B. Issue cha #1 vẫn mở.

## Phạm vi kiểm thử

- Nền dev [b404f3d](https://github.com/tranducanhyn99-prog/ocop-marketplace/commit/b404f3dc1c4a1d3c6730f418bb76c4f6b9a8b523) sau #106. [CI đã đạt](https://github.com/tranducanhyn99-prog/ocop-marketplace/actions/runs/51242833823) trên bộ kiểm thử đã merge gồm 117 Vitest và 48 Playwright.
- Kiểm tra cục bộ trên PostgreSQL 17 riêng với migration và seed. Chạy `node --import tsx scripts/check-demo-reset.ts` trên môi trường demo thử riêng, khôi phục hai lần và kiểm tra từ chối ba cấu hình sai. Chạy lại Phase 1 đạt 6/6.
- Sau khi bổ sung kiểm thử cục bộ, `npm run lint` gồm TypeScript và `npm run build` đạt. `npm test` đạt 118/118 trên 37 tệp. `npm run test:e2e -- --workers=2` đạt 50/50 trên desktop và mobile. Các ca bổ sung chưa chạy trên CI.
- T02 kiểm tra tổng tiền, vùng giao và yêu cầu bổ sung. Xem [tóm tắt desktop](summary-desktop.png), [mobile](summary-mobile.png), [kiểm duyệt desktop](review-desktop.png) và [mobile](review-mobile.png).
- Các ca bổ sung kiểm tra hồ sơ thiếu tệp, tìm theo thương hiệu và gợi ý không dấu, giỏ không có tuyến giao, mua lại, xác nhận nhận hàng và nhắc đúng một lần, lịch sử đối soát cùng quyền xuất Excel và PDF.
- Q1 áp dụng cho #43 và #44 theo quyết định của chủ dự án. VietQR và mô phỏng đạt. Chưa thực hiện giao dịch qua nhà cung cấp VNPAY Sandbox. Dữ liệu và dòng tiền đều giả lập.

## Các Issue đã đóng trong đợt này

Mỗi liên kết dẫn đến nhận xét nghiệm thu và bằng chứng của ticket.

| Ticket | Người phụ trách | Kết quả |
| --- | --- | --- |
| [T02 · #3](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/3#issuecomment-7981491344) | A | Thiết kế nguyên mẫu các màn hình chính |
| [T04 · #5](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/5#issuecomment-7981498959) | A | Xây dựng giao diện nền tảng Miền Việt |
| [T05 · #6](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/6#issuecomment-7981482106) | B | Thiết lập kiểm thử tự động và CI |
| [T06 · #7](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/7#issuecomment-7981524051) | B | Hoàn thiện môi trường demo ban đầu |
| [T07 · #8](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/8#issuecomment-7981523791) | A | Đăng ký và đăng nhập bằng email |
| [T08 · #9](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/9#issuecomment-7981525250) | B | Kiểm tra quyền theo vai trò và phạm vi |
| [T09 · #10](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/10#issuecomment-7981548327) | A | Khôi phục mật khẩu và thu hồi phiên |
| [T10 · #11](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/11#issuecomment-7981550623) | B | Chuyển vai trò và ghi nhật ký cấp quyền |
| [T11 · #12](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/12#issuecomment-7981549650) | A | Đăng nhập bằng Google |
| [T12 · #13](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/13#issuecomment-7981551293) | B | Quản lý địa chỉ và xác minh số điện thoại |
| [T13 · #14](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/14#issuecomment-7981574334) | A | Nộp hồ sơ đăng ký bán hàng |
| [T14 · #15](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/15#issuecomment-7981574695) | B | Lập hồ sơ người sản xuất |
| [T15 · #16](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/16#issuecomment-7981589362) | A | Duyệt hồ sơ và kích hoạt gian hàng |
| [T16 · #17](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/17#issuecomment-7981607636) | B | Xác nhận liên kết thành viên HTX hai chiều |
| [T17 · #18](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/18#issuecomment-7981608107) | A | Mời và phân quyền nhân viên gian hàng |
| [T18 · #19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/19#issuecomment-7981605425) | B | Công khai gian hàng và câu chuyện HTX |
| [T19 · #20](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/20#issuecomment-7981580186) | A | Quản lý danh mục và đề xuất ngành hàng |
| [T20 · #21](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/21#issuecomment-7981605574) | B | Soạn sản phẩm, biến thể và mùa vụ |
| [T21 · #22](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/22#issuecomment-7981618862) | B | Liên kết từng sản phẩm bán qua HTX |
| [T22 · #23](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/23#issuecomment-7981619785) | A | Duyệt và công bố sản phẩm địa phương |
| [T23 · #24](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/24#issuecomment-7981636074) | B | Ngăn bán trùng giữa thành viên và HTX |
| [T24 · #25](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/25#issuecomment-7981643550) | A | Xác minh, gia hạn và gỡ huy hiệu OCOP |
| [T25 · #26](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/26#issuecomment-7981641672) | B | Nhập và điều chỉnh tồn theo lô |
| [T26 · #27](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/27#issuecomment-7981637947) | A | Cấu hình vùng giao và mô phỏng phí vận chuyển |
| [T27 · #28](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/28#issuecomment-7981653209) | A | Ghi và xác nhận nhật ký sản xuất theo lô |
| [T28 · #29](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/29#issuecomment-7981656519) | B | Tính tồn khả dụng, cảnh báo và đề xuất lô FEFO |
| [T29 · #30](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/30#issuecomment-7981671785) | A | Quét mã QR công khai theo lô |
| [T30 · #31](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/31#issuecomment-7981686088) | B | Cách ly lô và hiển thị cảnh báo thu hồi |
| [T31 · #32](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/32#issuecomment-7981671678) | A | Xem chi tiết sản phẩm và chọn quy cách |
| [T32 · #33](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/33#issuecomment-7981675758) | B | Tìm kiếm tiếng Việt theo ba nhóm kết quả |
| [T33 · #34](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/34#issuecomment-7981684171) | A | Lọc, sắp xếp và khám phá theo vùng miền |
| [T35 · #36](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/36#issuecomment-7981685398) | A | Yêu thích, theo dõi và hỏi đáp công khai |
| [T37 · #38](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/38#issuecomment-7981687870) | A | Giỏ hàng nhiều gian hàng và Mua ngay |
| [T38 · #39](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/39#issuecomment-7981673121) | B | Giữ và phân bổ tồn an toàn khi có tranh chấp |
| [T39 · #40](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/40#issuecomment-7981713352) | A | Tách đơn dự kiến và tính lại tổng trước khi đặt |
| [T40 · #41](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41#issuecomment-7981723745) | B | Xác nhận đặt hàng và lưu từng đơn độc lập |
| [T41 · #42](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/42#issuecomment-7981733737) | A | Chọn COD và theo dõi tiền thu riêng từng đơn |
| [T42 · #43](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/43#issuecomment-7981735006) | B | Thanh toán trực tuyến và đối chiếu giao dịch mẫu |
| [T43 · #44](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/44#issuecomment-7981781939) | A | Kết hợp nhiều phương thức trong cùng lần đặt |
| [T46 · #47](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/47#issuecomment-7981781009) | B | Đổi địa chỉ và tự hủy đến lúc bàn giao |
| [T47 · #48](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/48#issuecomment-7981797489) | A | Soạn hàng FEFO và bàn giao từng vận đơn |
| [T51 · #52](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/52#issuecomment-7981575973) | A | Xác nhận nhận đủ, tự hoàn thành và mua lại |
| [T58 · #59](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/59#issuecomment-7981573843) | B | Đối soát và mô phỏng chi trả hằng tuần |

## Việc còn lại

- [#35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/35) Thiếu quản trị, duyệt và ẩn bài viết, chia sẻ Zalo trực tiếp.
- [#37](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/37) Chờ #35, cần nối bài đã duyệt và giỏ demo với luồng đặt hàng.
- [#49](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/49) Thiếu lịch sử liên hệ và phản hồi OCOP ở các mốc 12, 24, 48 giờ.
- [#53](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53) Thiếu lịch sử chuyển cấp và quyết định khi xử lý lại.
- [#55](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/55) Chờ #53 để kiểm tra hoàn tiền sau chuyển cấp.
- [#61](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/61) Biểu đồ mới thể hiện lượng xuất, chưa phản ánh hàng trả.
- [#63](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/63) Chờ #61 để đối chiếu báo cáo.

Phase 10 còn đủ 6 ticket. T64 chạy thử 6 ca với đơn cùng HTX, còn chờ #37, #61 và dữ liệu T63. T66 chờ #49 và #55. Chưa nghiệm thu T68 hay P0.
