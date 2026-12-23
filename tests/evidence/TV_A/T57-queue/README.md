# T57 · Hàng đợi thông báo của sàn

## Tự nhận và trả việc theo phương án A

Ngày 2026-12-23, commit 621303d từ 18ebee3. Tại /thong-bao, máy chủ lấy tài khoản và vai trò đang hoạt động từ phiên. Cùng một quy tắc kiểm tra quyền xử lý quyết định hiển thị nút và cho phép ghi. Chỉ người đang giữ được trả việc. Không có giao hộ hoặc trả thay.

1. Chạy lệnh Playwright bên dưới với tùy chọn `-g "two sessions"` để chạy riêng ca hai phiên kiểm duyệt. Hai người cùng mở một hồ sơ chưa nhận và bấm Nhận việc. Một phiên nhận thành công, phiên kia báo xung đột. Tải lại cả hai trang cho cùng mã người giữ.
2. Gửi lại biểu mẫu Trả việc dưới phiên đồng nghiệp. Máy chủ từ chối và giữ nguyên người nhận. Người giữ đánh dấu đã đọc rồi trả việc. Cả hai thấy hồ sơ trong bộ lọc chưa nhận, trạng thái đọc vẫn riêng. Đồng nghiệp nhận lại, người giữ cũ tìm thấy việc theo mã đồng nghiệp.
3. Vitest kiểm tra thêm Admin nhìn thấy cảnh báo OCOP của CSKH nhưng không nhận được, Admin có quyền xử lý hậu mãi vẫn không trả thay hoặc lấy việc đã có người nhận, người mua không thấy mã nhân viên. Kiểm tra mất vai trò và chuyển giai đoạn.

| Kết quả | Desktop | Mobile |
| --- | --- | --- |
| Phiên đang giữ | [Ảnh](holder-desktop.png) | [Ảnh](holder-mobile.png) |
| Hàng đợi sau khi trả | [Ảnh](returned-desktop.png) | [Ảnh](returned-mobile.png) |

PostgreSQL 17 riêng, migration và seed đạt. ESLint, TypeScript, build đạt. Vitest 117/117, Playwright 12/12 trong operations.spec.ts và phase-7.spec.ts. Hai phiên dùng dữ liệu giả lập. Chưa chạy CI từ xa.

## Lịch sử trước khi duyệt phương án A

Ngày 2026-12-23, nhánh feature/t53-t57-t64-a từ dc55689, mã 5ef5d45. Kiểm tra cục bộ với PostgreSQL 17 và dữ liệu giả lập.

- Migration 0035 tạo khóa duy nhất cho mỗi đối tượng và giai đoạn. Chạy lại migration thành công. Trạng thái đọc vẫn riêng theo từng tài khoản.
- Kiểm thử lớp lưu phân công với hai kiểm duyệt viên cùng nhận một hồ sơ đồng thời. Chỉ một lần ghi thành công, cả hai thấy cùng người phụ trách. Hồ sơ khác vẫn chưa có người nhận. Mất vai trò thì phân công cũ không còn hiệu lực, người còn vai trò có thể thay thế trong kiểm thử. CSKH không thể dùng khóa hồ sơ kiểm duyệt hay giả vai trò.
- Playwright dùng hai tài khoản kiểm duyệt, hai hồ sơ đã phân công sẵn và một hồ sơ trống. Lọc từng người, đã nhận, chưa nhận và tất cả. Hồi quy lọc gian hàng và quyền người mua. [Desktop](desktop.png) và [điện thoại](mobile.png).
- Tại 5ef5d45 chưa mở thao tác nhận, trả hay giao lại từ trình duyệt. Issue #58 và chính sách quyền chưa quy định ai được thực hiện. Không suy quyền nhận việc từ quyền xem. Kiểm thử đồng thời chạy tại lớp lưu, chưa phải hai phiên trình duyệt tự nhận.

## Chạy lại

Đặt DATABASE_URL và TEST_DATABASE_URL cùng trỏ tới PostgreSQL thử riêng tên mienviet_ci. Trên Windows có thể đặt PLAYWRIGHT_CHROMIUM_EXECUTABLE trỏ đến Chrome.

```sh
npm run db:migrate
npm run db:seed
npm run lint
npm test
npm run build
npm run test:e2e -- --workers=2 tests/e2e/operations.spec.ts tests/e2e/phase-7.spec.ts
```

Ở mốc 5ef5d45, ESLint, TypeScript và build đạt. Vitest đạt 117/117. Playwright đạt 10/10 trên máy tính và điện thoại.
