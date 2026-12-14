# Kiến trúc hệ thống OCOP Marketplace

Đợt 7 đã chốt các quyết định kỹ thuật 131–150 cho [phạm vi MVP và lộ trình P1](pham-vi-mvp.md). Tài liệu mô tả kiến trúc mục tiêu và cách kiểm thử khi triển khai.

## Kiến trúc tổng thể (131–135)

| Câu | Quyết định |
| --- | --- |
| 131 | Backend là một ứng dụng Spring Boot theo kiến trúc Modular Monolith trong P0 và P1. Các mô-đun nghiệp vụ có ranh giới riêng để có thể tách dịch vụ khi quy mô vận hành đòi hỏi. |
| 132 | Dùng một monorepo cho frontend, backend, tài liệu và hạ tầng. Các thay đổi liên quan có thể được kiểm tra trong cùng một pull request. |
| 133 | Frontend và backend chạy riêng, trao đổi qua REST API. OpenAPI mô tả hợp đồng API, Swagger UI phục vụ tra cứu và thử nghiệm. |
| 134 | Backend tổ chức theo nghiệp vụ (Package by Feature). Trong từng mô-đun, áp dụng Clean Architecture để tách quy tắc nghiệp vụ, ca sử dụng, API và hạ tầng khi cần. |
| 135 | Áp dụng Domain-Driven Design theo độ phức tạp của nghiệp vụ. Dùng [từ điển chung](../GLOSSARY.md) để đặt tên thực thể, quy tắc và sự kiện miền. |

Ví dụ, khi khách mua dâu tây và cà phê từ cùng một HTX, mô-đun đặt hàng tách đơn theo điều kiện giao. Kho giữ số lượng cho từng đơn. Thanh toán ghi nhận một giao dịch chung hoặc nhiều giao dịch riêng. Khi một đơn hết hạn, hệ thống giải phóng đúng lượng hàng của đơn đó. Mô-đun thông báo tiếp nhận sự kiện để gửi kết quả cho người mua.

### Cấu trúc dự kiến của repository

```text
ocop-marketplace/
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   ├── features/
│   │   ├── hooks/
│   │   ├── lib/
│   │   ├── services/
│   │   └── types/
│   └── public/
├── backend/
│   ├── src/main/java/vn/ocop/marketplace/
│   └── src/test/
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
├── docker-compose.yml
├── GLOSSARY.md
├── AGENTS.md
├── SPEC.md
└── README.md
```

| Nhóm nghiệp vụ | Gói Java dự kiến trong `vn.ocop.marketplace` |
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
| 136 | Backend | Java 21, Spring Boot, Maven. |
| 137 | Frontend | Next.js App Router, React và TypeScript. Ưu tiên khả năng lập chỉ mục tìm kiếm cho trang sản phẩm, gian hàng và HTX. |
| 138 | Giao diện | Tailwind CSS, shadcn/ui, Lucide Icons và Recharts cho biểu đồ. Dùng chung hệ thống nhận diện của sàn. |
| 139 | Dữ liệu và biểu mẫu | TanStack Query quản lý dữ liệu API. Zustand quản lý trạng thái giao diện dùng chung. React Hook Form và Zod xử lý biểu mẫu và kiểm tra dữ liệu. |
| 140 | Dữ liệu nghiệp vụ | PostgreSQL, Spring Data JPA và Hibernate. Flyway quản lý các phiên bản lược đồ cơ sở dữ liệu. |

## Xác thực, lưu trữ và dịch vụ hỗ trợ (141–145)

| Câu | P0 | Hướng mở rộng |
| --- | --- | --- |
| 141 | Spring Security quản lý phiên đăng nhập bằng cookie HttpOnly. Hỗ trợ Google OAuth2 và băm mật khẩu bằng BCrypt. Kiểm tra vai trò, quyền sở hữu và phạm vi gian hàng hoặc HTX khi truy cập dữ liệu. | P1 mở rộng đăng nhập và quản lý thiết bị theo lộ trình tài khoản. |
| 142 | Lưu ảnh và giấy tờ trong dịch vụ lưu trữ đối tượng tương thích S3 chạy qua Docker khi phát triển. Tách tài nguyên công khai và hồ sơ riêng tư. | Dùng cùng cơ chế lưu trữ cho video trong P1. |
| 143 | Tìm kiếm bằng PostgreSQL với `unaccent`, `pg_trgm` và các chỉ mục phù hợp. Kiểm tra tìm kiếm tiếng Việt với cả truy vấn có dấu và không dấu. | P1 xem xét OpenSearch khi quy mô dữ liệu hoặc nhu cầu tìm kiếm tăng. |
| 144 | Dùng Spring Scheduler, lưu trạng thái tác vụ trong PostgreSQL và bảo đảm xử lý lặp chỉ tạo hiệu lực nghiệp vụ một lần. | P1 bổ sung Redis cho bộ nhớ đệm và RabbitMQ cho hàng đợi khi cần. |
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
| 146 | Backend dùng JUnit 5, Mockito và Testcontainers. Frontend dùng Vitest và React Testing Library. Playwright kiểm thử luồng đầu cuối qua giao diện. |
| 147 | Docker Compose chạy PostgreSQL, dịch vụ lưu trữ và các dịch vụ hỗ trợ từ đầu. Cấu hình demo chạy được cả frontend và backend trên máy cá nhân. |
| 148 | Tách cấu hình development, test, staging và production. Chuẩn bị dữ liệu có nhãn giả lập, tài khoản theo vai trò và kịch bản trình diễn. |
| 149 | Theo dõi đặc tả và ticket bằng GitHub Issues. Mỗi tính năng được phát triển từ `dev` trên nhánh riêng, áp dụng TDD và review qua pull request vào `dev`. GitHub Actions chạy build, lint và test. Chỉ cập nhật `main` qua pull request từ `dev`. Cấm push trực tiếp lên `main`. |
| 150 | P0 ưu tiên demo cục bộ. Chuẩn bị cấu hình cho VPS Linux với Docker Compose, Nginx và HTTPS khi cần trình diễn công khai. |

Playwright kiểm thử [luồng trình diễn và năm ngoại lệ](thiet-ke-va-ke-hoach-trien-khai.md#kịch-bản-trình-diễn-p0) qua giao diện. Kiểm thử tích hợp qua API với PostgreSQL trong Testcontainers bổ sung các trường hợp tranh chấp tồn kho, giao dịch lặp và mốc thời gian. Kiểm tra kết quả quan sát được như số lượng còn bán, số tiền đã hoàn và trạng thái từng đơn.

Quy trình Matt Pocock Skills đi từ `grill-with-docs` và `domain-modeling` đến `to-spec`, `to-tickets`, sau đó triển khai từng ticket bằng `implement`, `tdd` và `code-review`. Khi tạo commit, chỉ chọn mã nguồn, cấu hình và tài liệu thuộc dự án. Các bài tập cá nhân và tài liệu học phần nằm ngoài phạm vi repository của sàn.

## Hồ sơ quyết định kiến trúc

- [Monorepo và backend chia theo mô-đun](adr/0001-monorepo-modular-monolith.md)
- [PostgreSQL cho giao dịch và tìm kiếm P0](adr/0002-postgresql.md)
- [Tác vụ nền có trạng thái và khả năng chạy lại](adr/0003-tac-vu-nen.md)
