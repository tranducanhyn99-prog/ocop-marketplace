# T08 — Ma trận quyền P0

Nguồn nghiệp vụ: [T08 · #9](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/9) và [phạm vi MVP](pham-vi-mvp.md#vai-trò-và-phạm-vi-quyền). Chính sách chạy độc lập nằm ở [`authorization.ts`](../src/server/authorization.ts); đây chưa phải xác thực hay tích hợp API/điều hướng.

| Vai trò | Phạm vi của quyền đang dùng | Hành động P0 trong chính sách |
| --- | --- | --- |
| Guest | Công khai | Khám phá và thêm vào giỏ |
| Customer | Tài khoản của mình | Đơn, địa chỉ, đánh giá, khiếu nại của mình |
| Producer | Tài khoản của mình | Hồ sơ, nhật ký sản xuất và liên kết của mình |
| Seller | Gian hàng được cấp | Quản lý gian hàng, nhân viên, xử lý đơn, kho, xem doanh thu |
| Cooperative Manager | HTX được cấp | Quản lý hồ sơ HTX, thành viên và sản phẩm liên kết |
| Warehouse Staff | Gian hàng được cấp | Quản lý kho/lô và chuẩn bị hàng; không có quyền tài chính |
| Order Staff | Gian hàng được cấp | Xử lý đơn; không có quyền tài chính |
| Moderator | Sàn, trong nghiệp vụ kiểm duyệt | Xem xét hồ sơ, sản phẩm và chứng nhận để duyệt |
| Support Staff | Sàn, trong nghiệp vụ CSKH | Hỗ trợ và xử lý khiếu nại/tranh chấp |
| Finance Staff | Gian hàng được cấp quyền tài chính | Xem doanh thu, đối soát, xử lý hoàn tiền |
| Admin | Sàn, trong nghiệp vụ quản trị | Quản trị vận hành và phân xử vụ việc chuyển cấp |
| Super Admin | Sàn, trong nghiệp vụ quản trị hệ thống | Quản lý quyền quản trị và cấu hình hệ thống |

`platform` không có nghĩa là truy cập mọi hồ sơ, dữ liệu gian hàng hoặc doanh thu. Quản lý HTX cần chuyển sang quyền tài chính được cấp cho gian hàng tương ứng để xem báo cáo doanh thu thành viên. Đây là các nhóm hành động tối thiểu; khi có API cho một nghiệp vụ, kiểm tra thêm các điều kiện của bản ghi (ví dụ ai được xử lý khiếu nại hoặc hồ sơ đang ở trạng thái nào).

## Tích hợp sau khi hết phụ thuộc

- **T08 sau T04:** dùng cùng chính sách cho Route Handlers và điều hướng phía server. Đọc phạm vi đích từ bản ghi đã truy vấn hoặc lọc truy vấn theo phạm vi đã xác thực, không dùng mã gian hàng/HTX do client gửi làm bằng chứng quyền. Thử URL/mã đối tượng với hai gian hàng, gồm ca đọc doanh thu. Điều hướng không thay thế kiểm tra ở API. Dữ liệu phiên thử phải ở test, không có header/cookie bypass trong ứng dụng chạy thật.
- **T10 sau T07 và T08:** đọc đúng một quyền đang chọn từ phiên thật, đối chiếu quyền còn hiệu lực trên server. Chuyển vai trò không cộng quyền của các vai trò còn lại; quyền bị thu hồi phải mất hiệu lực ở lần truy cập sau. Đây là nơi triển khai phiên, kiểm tra cấp/thu hồi và audit, chưa thực hiện ở bước này.
- **T12 sau T07:** dùng phạm vi `self` từ tài khoản xác thực để kiểm tra địa chỉ và lưu xác minh điện thoại; chưa triển khai OTP ở bước này.

## Chạy kiểm thử độc lập

```bash
npm ci
npm test -- tests/authorization.test.ts
npm run lint
```

Bộ test chính sách chạy bằng fixture trong bộ nhớ, không cần ứng dụng đang chạy hoặc PostgreSQL. Ca API thực tế và điều hướng vẫn là tiêu chí nghiệm thu T08 chưa hoàn thành.
