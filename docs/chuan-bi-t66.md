# Chuẩn bị nghiệm thu T66 và rà phụ thuộc Phase 9

Đối chiếu ngày 2026-12-22 trên bản tích hợp [#102 tại `9af9488`](https://github.com/tranducanhyn99-prog/ocop-marketplace/commit/9af9488dad37c31fe9aea736ff4a103545cc995c). CI của bản này đạt và PR đang chờ B review. T66 đang chuẩn bị dữ liệu, thao tác và tiêu chí đối chiếu. Kết quả của từng ca bên dưới cần được ghi riêng khi chạy đủ qua giao diện. [Issue T66 #67](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/67)

## Dữ liệu kiểm thử

- Dùng PostgreSQL riêng `mienviet_test` hoặc `mienviet_ci`, với `DATABASE_URL` và `TEST_DATABASE_URL` cùng trỏ vào DB thử. Dùng tài khoản giả lập có email `example.org`, thông tin và tiền mô phỏng. Cấp ID mới cho từng ca và mỗi lần chạy desktop/mobile.
- Tạo một HTX mẫu, người bán, nhân viên kho, nhân viên tài chính, CSKH và hai người mua có địa chỉ và điện thoại mẫu đã xác minh. Dùng hai phiên trình duyệt riêng cho ca tranh tồn và một cửa sổ khách chưa đăng nhập để mở QR. Dùng dữ liệu theo vai trò hiện có, không dùng tài khoản thật.
- Dữ liệu chung gồm dâu tây 230.000 đ, cà phê 120.000 đ và mật ong 200.000 đ. Dâu thuộc nhóm tươi, hai món còn lại thuộc cùng nhóm hàng thường và cùng HTX. Chọn vùng có phí giao bằng 0, đơn tươi 230.000 đ và đơn thường 320.000 đ. Nếu fixture đặt hạn dùng, lô hợp lệ phải còn đủ hạn sau thời gian chuẩn bị, vận chuyển và ngưỡng thời gian còn lại.
- Mỗi ca dùng giỏ, đơn và lô độc lập. Chỉ dùng DB để tạo điều kiện đầu vào, tiến thời gian và kiểm tra hậu điều kiện. Người chạy thực hiện hành vi người dùng qua giao diện và ghi ảnh, trace hoặc kết quả nhìn thấy. Mỗi ca ghi SHA, trình duyệt, mã đơn/lô giả lập và thời điểm kiểm tra.

## Năm ca Playwright cần chuẩn bị

| Ca | Dữ liệu và thao tác qua giao diện | Kết quả cần thấy và đối chiếu |
| --- | --- | --- |
| **01 · Tranh chấp tồn** | Một SKU giá 230.000 đ, chỉ một lô khả dụng 5 hộp, hai người mua cùng vùng hỗ trợ. Cả hai chọn 4 hộp, xem dự kiến 920.000 đ trước khi bấm xác nhận gần như đồng thời. | Một người có đơn, người còn lại thấy 1 hộp khả dụng và được tự chọn lại. Giữ đúng 4 hộp. Khi người thua chọn 1 hộp và xem lại, tổng là 230.000 đ. Đối chiếu đúng một đơn với yêu cầu mua 4 và không phát sinh thu tiền cho lần thất bại. |
| **02 · Ngoài vùng giao** | Giỏ có đủ ba món. Địa chỉ thứ nhất dùng tuyến 6 giờ. Địa chỉ thứ hai có tuyến 36 giờ, trong khi giới hạn vận chuyển của dâu là 24 giờ và hàng thường vẫn đủ điều kiện. Thử lại với giỏ chỉ còn dâu. | Khi đổi địa chỉ, dâu vẫn ở trong giỏ kèm lý do, tổng dự kiến từ 550.000 đ còn 320.000 đ sau báo giá mới. Người mua xác nhận phần hợp lệ qua giao diện. Với giỏ chỉ có dâu, nút đặt hàng bị chặn và không sinh đơn. |
| **03 · OCOP hết hạn trước bàn giao** | Đơn dâu đã trả VietQR mẫu 230.000 đ, người bán đã xác nhận và chưa bàn giao, lô thực phẩm còn hạn. Dùng sản phẩm được duyệt theo hồ sơ OCOP, không có chứng nhận thay thế hoặc bản duyệt hàng địa phương. Lưu ảnh chụp chứng nhận hợp lệ lúc đặt, sau đó để chứng nhận hết hạn. Dùng `reviewOcopOrders(db, now)` trên DB thử để chạy quét đầu tiên tại `t0`, ngay trước và đúng các mốc 12, 24, 48 giờ kể từ lần quét đầu. | Ẩn huy hiệu khi chứng nhận hết hạn và chặn mua mới theo quy tắc đang áp dụng. Người mua thấy chờ phản hồi rồi nhắc, CSKH thấy hồ sơ ở mốc 24 giờ, người bán bị chặn bàn giao khi đơn đang giữ. Mốc 48 giờ hủy và giải phóng tồn đúng đơn. Chạy quét lặp để đối chiếu chỉ tạo một khoản hoàn 230.000 đ. Đơn kiểm soát vẫn tiếp tục. |
| **04 · Hủy trước bàn giao** | Người mua trả chung VietQR mô phỏng 550.000 đ. Người bán xác nhận đơn dâu và tạo mã vận đơn tại `/don-ban`. Người mua hủy riêng đơn dâu tại `/don-hang` trước khi người bán bấm bàn giao. Với một đơn đối chứng đã bàn giao, kiểm tra quyền tự hủy biến mất. | Người mua thấy hoàn 230.000 đ cho đơn dâu. Nhân viên tài chính thấy đúng một khoản tương ứng tại `/tra-soat`, kể cả khi gửi lại yêu cầu. Đơn hàng thường vẫn giữ 320.000 đ đã thu và có thể tiếp tục xử lý. Đối chiếu mốc tạo vận đơn và bàn giao riêng biệt. |
| **05 · Thu hồi đúng lô** | Cùng SKU có lô A và B. Đơn mẫu đã giao 1 hộp từ A và 1 hộp từ B. Đơn đối chứng chỉ có B. Nhân viên kho dùng **Thu hồi theo lô** cho A ở `/kho-hang`. Người mua mở `/don-hang`, CSKH mở `/hau-mai`, khách mở QR A và B. | Hồ sơ thu hồi chỉ có số lượng 1 từ lô A của đơn bị ảnh hưởng. QR A cảnh báo cách ly, QR B và đơn đối chứng không đổi. Lô B còn khả dụng. Trang truy xuất công khai không hiển thị mã đơn, địa chỉ người mua hay bằng chứng riêng. |

Ở ca 03, thời gian trình duyệt không điều khiển thời gian trên máy chủ. Dùng tham số `now` của tác vụ OCOP và tạo dữ liệu có chứng nhận đã hết hạn khi cần kiểm tra trang công khai đọc đồng hồ thật. Cho mỗi mốc, đọc trạng thái qua giao diện sau khi tác vụ hoàn tất. Kiểm tra chặn bàn giao bằng kết quả nghiệp vụ, kể cả khi nút còn xuất hiện.

## Kiểm thử hiện có để tái sử dụng

- [Phase 7](../tests/e2e/phase-7.spec.ts) kiểm tra trả chung, hủy một phần và hai yêu cầu đặt hàng đồng thời qua API. Ca 01 cần đưa cả hai lần xác nhận từ trình duyệt. Ca 04 cần thêm xác nhận của người bán và tạo vận đơn trước khi khách hủy.
- [Luồng checkout A](../tests/e2e/a-checkout.spec.ts) đã có đổi địa chỉ, hàng không giao được và các đơn riêng. Ca 02 cần cố định bộ dữ liệu 550.000 đ → 320.000 đ và thêm giỏ chỉ có hàng không hợp lệ.
- [Kiểm thử hậu mãi](../tests/after-sales.test.ts), [giao nhận](../tests/dispatch.test.ts) và [Playwright OCOP](../tests/e2e/after-sales.spec.ts) có kiểm tra nghiệp vụ liên quan. Cần thêm luồng giao diện theo mốc 12/24/48 giờ và ca kho → khách → CSKH → QR. Playwright OCOP hiện kiểm tra chứng nhận bị thu hồi khi đơn đang giao.

```powershell
npm run db:migrate
npm run db:seed
npm test -- tests/checkout.test.ts tests/a-payments.test.ts tests/eta.test.ts tests/dispatch.test.ts tests/after-sales.test.ts tests/finance.test.ts
npm run build
npm run test:e2e -- tests/e2e/a-checkout.spec.ts tests/e2e/phase-7.spec.ts tests/e2e/after-sales.spec.ts tests/e2e/phase-9.spec.ts --workers=2
```

Ngày 2026-12-22, chạy lại trên PostgreSQL 17 riêng tại `9af9488`. Migration, seed và build đạt. Bộ được chọn đạt **32/32 Vitest** và **8/8 Playwright** trên desktop/mobile. Đây là kết quả của các bài hiện có. Năm ca T66 vẫn cần chạy theo bảng trên trước khi ghi nghiệm thu.

## Giao thiếu chuyển hoàn

Ngày 2026-12-23, A ghép hai commit của B `ed40cac` và `b51e7b3` vào nhánh #102. Dùng [ca giao thiếu](../tests/e2e/short-delivery.spec.ts) để kiểm tra hồi quy khi chạy T66. Ghi kết quả riêng bên cạnh năm ngoại lệ của [#67](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/67).

1. Xuất 3 đơn vị cùng SKU, giao 2 rồi chuyển hoàn. Gửi lại sự kiện thất bại cùng khóa. Trên trang đơn hàng của khách, kiểm tra đúng một tra soát cho 1 đơn vị thiếu, trạng thái đang chuyển hoàn và nút xác nhận nhận đủ đã ẩn.
2. Gửi yêu cầu trả 2 đơn vị đã nhận. Kiểm tra hồ sơ hậu mãi tách khỏi tra soát giao thiếu và COD chưa thu không hiện khoản hoàn. Chạy trên desktop và mobile. Ca hiện có tạo sự kiện vận chuyển qua hàm nghiệp vụ và thao tác trả hàng qua giao diện.
3. Đối chiếu [kiểm thử COD và VietQR](../tests/dispatch.test.ts) cho yêu cầu trả 3 bị từ chối, gửi lặp, chặn tự hoàn thành và chặn đối soát. Khi kiểm tra dữ liệu cũ, ghi riêng đơn thiếu hồ sơ vì bản vá chỉ tạo tra soát lúc chuyển trạng thái.

### Đối chiếu T61

Theo [bàn giao của B tại #62](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/62#issuecomment-7958516280), dùng cùng kỳ, gian hàng và SKU trên dashboard T59, báo cáo đơn hàng và báo cáo giao vận T61. Đối chiếu cả Excel và PDF.

| Ca | Xuất kho | Thực giao | Thiếu khi chuyển hoàn | Đơn giao đủ |
| --- | ---: | ---: | ---: | ---: |
| Nhận 2 rồi chuyển hoàn phần thiếu | 3 | 2 | 1 | 0 |
| Giao lại thành công, nhận đủ 3 | 3 | 3 | 0 | 1 |

Đọc số xuất từ `shippedLots`. Với đơn chuyển hoàn sau giao thiếu, lấy số thực giao lũy kế theo SKU từ `dispatchEvents.actual` của lần `short` cuối. Thử hai lần báo lũy kế 1 rồi 2 và phát lại sự kiện cuối, kết quả vẫn là 2. Khi giao lại thành công, dùng kết quả giao đủ. Đối chiếu tiền thực thu và hoàn riêng với dữ liệu tài chính của B. Kiểm tra tổng theo đơn để nhiều sự kiện và hồ sơ không làm tăng số đơn.

## Điều kiện tiếp tục T57, T59 và T61

Mục **Blocked by** trên GitHub khớp với SPEC. Các Issue chặn trực tiếp trong bảng đều đang mở tại lần kiểm tra này. Khi các Issue chặn được đóng, đồng bộ `dev` và xác nhận các nguồn bên dưới trên bản tích hợp đã review trước khi triển khai từng ticket.

| Ticket A | Blocked by | Nguồn đã thấy trên #102 và phần cần xác nhận khi tiếp tục |
| --- | --- | --- |
| **T66 #67** | T44 #45, T48 #49, T50 #51, T54 #55 | Có checkout, quét OCOP, thu hồi và hoàn mô phỏng. Chờ xác nhận trên `dev` rồi dựng fixture độc lập và chạy đủ năm ca. |
| **T57 #58** | T44 #45, T45 #46, T48 #49, T52 #53 | `expireCheckout` có trạng thái hết hạn, `dispatchEvents` có lịch sử nhắc xác nhận, `ocopStage` và `ocopSince` phản ánh trạng thái hiện tại, `orderCases` lưu hồ sơ hậu mãi. Đối chiếu nguồn lịch sử từng lần nhắc, liên hệ OCOP và chuyển cấp CSKH trước khi thiết kế hộp thông báo để tránh mất hoặc nhân đôi sự kiện. Sau đó đối chiếu cấu hình Admin với giá trị mà các luồng thực sự đọc. |
| **T59 #60** | T49 #50, T53 #54, T56 #57 | Có lô thực xuất, sự kiện giao thiếu, đánh giá và `orderFinance`. Chốt cách đối chiếu đơn đủ điều kiện và số lượng thực giao với đơn đã hoàn, giao dịch chung, khoản hoàn và kỳ chi. Dùng khoảng thời gian theo giờ Việt Nam, kiểm tra dữ liệu ngoài phạm vi vai trò và so sánh kỳ rỗng. Lọc một lần theo ID đơn để thanh toán chung không làm đếm lặp. |
| **T61 #62** | T50 #51, T55 #56, T57 #58, T59 #60 | B có bộ xuất 6 báo cáo. A đối chiếu 8 báo cáo vận hành với nguồn đã xác nhận của T57/T59, dữ liệu thu hồi T50 và lịch sử vi phạm T55. Tái sử dụng bộ xuất và phạm vi quyền thích hợp, đối chiếu số liệu với dashboard cùng kỳ và cùng bộ lọc, rồi kiểm tra quyền trên URL tải Excel/PDF. |

Nguồn đối chiếu thêm gồm [dispatch.ts](../src/server/dispatch.ts), [after-sales.ts](../src/server/after-sales.ts), [finance.ts](../src/server/finance.ts), [reports.ts](../src/server/reports.ts) và [bảng tám báo cáo cần có](../tests/evidence/TV_A/Phase-7-8-9/README.md#đối-chiếu-phạm-vi-báo-cáo).
