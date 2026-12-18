# Kiến trúc hệ thống OCOP Marketplace

Các quyết định kỹ thuật 131–150 áp dụng cho [phạm vi MVP và lộ trình P1](pham-vi-mvp.md). Trước Phase 1, nhóm chọn Next.js full-stack thay cho kiến trúc hai ứng dụng. Phạm vi nghiệp vụ P0 không đổi.

## Kiến trúc tổng thể (131–135)

| Câu | Quyết định |
| --- | --- |
| 131 | P0 dùng một ứng dụng Next.js full-stack chạy Node.js, tổ chức theo mô-đun nghiệp vụ; không có backend triển khai riêng. |
| 132 | Một repository chứa ứng dụng, tài liệu và cấu hình hạ tầng; rà soát thay đổi liên quan trong cùng pull request. |
| 133 | Route Handlers cung cấp API HTTP, mô tả bằng OpenAPI. Trang render phía server gọi trực tiếp mô-đun server thay vì gọi HTTP vòng về chính ứng dụng. T03 chỉ cần tệp OpenAPI viết tay, chưa cần Swagger UI hay trình sinh tài liệu. |
| 134 | Tách quy tắc nghiệp vụ và kiểm tra quyền vào mô-đun phía server để cả Route Handlers và trang server dùng chung. |
| 135 | Áp dụng Domain-Driven Design theo độ phức tạp của nghiệp vụ. Dùng [từ điển chung](../GLOSSARY.md) để đặt tên thực thể, quy tắc và sự kiện miền. |

Ví dụ, khi khách mua dâu tây và cà phê từ cùng một HTX, mô-đun đặt hàng tách đơn theo điều kiện giao. Kho giữ số lượng cho từng đơn. Thanh toán ghi nhận một giao dịch chung hoặc nhiều giao dịch riêng. Khi một đơn hết hạn, hệ thống giải phóng đúng lượng hàng của đơn đó. Mô-đun thông báo tiếp nhận sự kiện để gửi kết quả cho người mua.

### Cấu trúc dự kiến của repository

```text
ocop-marketplace/
├── src/
│   ├── app/              # Trang và Route Handlers
│   ├── components/
│   └── server/           # Mô-đun nghiệp vụ và truy cập dữ liệu
├── public/               # Chỉ tài nguyên công khai, kể cả ảnh mẫu
├── drizzle/              # Migration PostgreSQL
├── docs/
│   ├── agents/
│   ├── adr/
│   ├── khao-sat-ocop/
│   ├── pham-vi-mvp.md
│   └── kien-truc-he-thong.md
├── infrastructure/
├── TV/
│   ├── A.md
│   └── B.md
├── compose.yaml
├── GLOSSARY.md
├── AGENTS.md
├── SPEC.md
└── README.md
```

| Nhóm nghiệp vụ | Mô-đun dự kiến trong `src/server` |
| --- | --- |
| Danh tính, người bán và HTX | `identity`, `seller`, `cooperative` |
| Sản phẩm, OCOP, kho và truy xuất | `catalog`, `certification`, `inventory`, `traceability` |
| Giỏ hàng, đặt hàng và vận chuyển | `cart`, `ordering`, `shipping` |
| Thanh toán và đối soát | `payment`, `settlement` |
| Đánh giá, thông báo, kiểm duyệt và báo cáo | `review`, `notification`, `moderation`, `reporting` |
| Thành phần dùng chung | `shared` |

## Công nghệ ứng dụng (136–140)

| Câu | Thành phần | Lựa chọn |
| --- | --- | --- |
| 136 | Máy chủ ứng dụng | Next.js trên Node.js 24, TypeScript, npm và `package-lock.json`. Route Handlers và các mô-đun nghiệp vụ chạy trong cùng ứng dụng. |
| 137 | Frontend | Next.js App Router, React và TypeScript. Ưu tiên khả năng lập chỉ mục tìm kiếm cho trang sản phẩm, gian hàng và HTX. |
| 138 | Giao diện | Tailwind CSS, shadcn/ui, Lucide Icons và Recharts cho biểu đồ. Dùng chung hệ thống nhận diện của sàn. |
| 139 | Dữ liệu và biểu mẫu | TanStack Query quản lý dữ liệu API. Zustand quản lý trạng thái giao diện dùng chung. React Hook Form và Zod xử lý biểu mẫu và kiểm tra dữ liệu. |
| 140 | Dữ liệu nghiệp vụ | PostgreSQL và Drizzle ORM/Kit. Migration quản lý lược đồ; lệnh seed riêng tạo dữ liệu kiểm tra. Có thể dùng SQL khi cần. |

## Xác thực, lưu trữ và dịch vụ hỗ trợ (141–145)

| Câu | P0 | Hướng mở rộng |
| --- | --- | --- |
| 141 | Hỗ trợ đăng nhập email/mật khẩu và Google OAuth2, băm mật khẩu bằng BCrypt, phiên dùng cookie HttpOnly có thể thu hồi. Chọn thư viện xác thực ở Phase 2 sau khi đối chiếu các ca nghiệm thu; chưa cài trong T03. Kiểm tra vai trò, quyền sở hữu và phạm vi gian hàng hoặc HTX khi truy cập dữ liệu. | P1 mở rộng đăng nhập và quản lý thiết bị theo lộ trình tài khoản. |
| 142 | Cloudinary chỉ lưu ảnh công khai đã duyệt, tích hợp khi tính năng ảnh đầu tiên cần. Tệp chờ duyệt và hồ sơ riêng tư dùng ổ đĩa ngoài `public` trong demo một instance, chỉ dùng dữ liệu giả lập; Next.js kiểm tra quyền trước khi trả tệp. PostgreSQL lưu metadata và khóa tham chiếu. T03–T06 dùng ảnh mẫu cục bộ, không cần tài khoản Cloudinary. | Chốt lại lưu trữ và sao lưu tệp riêng trước khi nhận hồ sơ thật hoặc chạy nhiều instance. |
| 143 | Tìm kiếm bằng PostgreSQL với `unaccent`, `pg_trgm` và các chỉ mục phù hợp. Kiểm tra tìm kiếm tiếng Việt với cả truy vấn có dấu và không dấu. | P1 xem xét OpenSearch khi quy mô dữ liệu hoặc nhu cầu tìm kiếm tăng. |
| 144 | Chạy tác vụ TypeScript bằng lệnh riêng khi ticket tương ứng cần. Demo có thể chạy thủ công; vận hành tự động đặt lịch ngoài tiến trình web. PostgreSQL lưu trạng thái để chạy lại không tạo hiệu lực lần hai. | P1 bổ sung Redis cho bộ nhớ đệm và RabbitMQ cho hàng đợi khi cần. |
| 145 | Mỗi tích hợp thanh toán, vận chuyển, email và OTP có adapter riêng và chế độ mô phỏng để phát triển, trình diễn. Dùng dữ liệu thử nghiệm cho dòng tiền, gồm VNPAY Sandbox. | P1 áp dụng cùng nguyên tắc cho đối tác vận chuyển, thanh toán và AI. |

### Tác vụ nền trong P0

- Giải phóng lượng tồn đã giữ khi hết hạn chờ thanh toán, mặc định 15 phút.
- Nhắc người bán và hủy đơn quá hạn theo từng nhóm hàng. Theo dõi các đơn chờ người mua xác nhận lại khi chứng nhận OCOP hết hạn.
- Cảnh báo lô cận hạn, nhắc gia hạn chứng nhận OCOP và xử lý chứng nhận hết hiệu lực.
- Nhắc người mua sau 24 giờ và tự động hoàn thành đơn sau 72 giờ kể từ khi giao đủ nếu đủ điều kiện.
- Đối soát doanh thu vào thứ Hai hằng tuần. Gửi thông báo, xử lý hoàn tiền và theo dõi các giao dịch cần tra soát.

Các mốc thời gian và điều kiện áp dụng theo [quy tắc nghiệp vụ](pham-vi-mvp.md). Khi chạy lại tác vụ, hệ thống kiểm tra trạng thái hiện tại của đơn và giao dịch trước khi thay đổi tồn kho hoặc ghi nhận kết quả thanh toán.

## Kiểm thử, quy trình phát triển và triển khai (146–150)

| Câu | Quyết định |
| --- | --- |
| 146 | Vitest kiểm thử logic và tích hợp API với PostgreSQL thật; React Testing Library kiểm thử component tương tác; Playwright kiểm thử đầu cuối. CI dùng PostgreSQL service container. |
| 147 | Docker Compose chạy PostgreSQL; ứng dụng Next.js chạy trực tiếp bằng npm trong Phase 1. Demo dùng cấu hình riêng; lệnh reset chỉ chạy khi cả cấu hình môi trường và tên cơ sở dữ liệu khớp demo. |
| 148 | Tách cấu hình development, test, staging và production. Chuẩn bị dữ liệu có nhãn giả lập, tài khoản theo vai trò và kịch bản trình diễn. |
| 149 | Theo dõi đặc tả và ticket bằng GitHub Issues. Mỗi tính năng được phát triển từ `dev` trên nhánh riêng, áp dụng TDD và review qua pull request vào `dev`. GitHub Actions chạy build, lint và test. Chỉ cập nhật `main` qua pull request từ `dev`. Cấm push trực tiếp lên `main`. |
| 150 | P0 ưu tiên demo cục bộ. T67 đóng gói một ứng dụng Next.js cùng PostgreSQL bằng Docker Compose và kiểm tra sao lưu/khôi phục cơ sở dữ liệu lẫn thư mục tệp riêng tư. Khi cần trình diễn công khai, chuẩn bị VPS Linux, Nginx và HTTPS; chỉ dùng dữ liệu giả lập. |

Playwright kiểm thử [luồng trình diễn và năm ngoại lệ](thiet-ke-va-ke-hoach-trien-khai.md#kịch-bản-trình-diễn-p0) qua giao diện. Kiểm thử tích hợp qua API với PostgreSQL thật trong môi trường test bổ sung các trường hợp tranh chấp tồn kho, giao dịch lặp và mốc thời gian. Kiểm tra kết quả quan sát được như số lượng còn bán, số tiền đã hoàn và trạng thái từng đơn.

Quy trình Matt Pocock Skills đi từ `grill-with-docs` và `domain-modeling` đến `to-spec`, `to-tickets`, sau đó triển khai từng ticket bằng `implement`, `tdd` và `code-review`. Khi tạo commit, chỉ chọn mã nguồn, cấu hình và tài liệu thuộc dự án. Các bài tập cá nhân và tài liệu học phần nằm ngoài phạm vi repository của sàn.

## Hồ sơ quyết định kiến trúc

- [Một ứng dụng Next.js chia theo mô-đun](adr/0001-monorepo-modular-monolith.md)
- [PostgreSQL cho giao dịch và tìm kiếm P0](adr/0002-postgresql.md)
- [Tác vụ nền có trạng thái và khả năng chạy lại](adr/0003-tac-vu-nen.md)
