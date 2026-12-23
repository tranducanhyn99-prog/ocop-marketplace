# T57 · Hàng đợi thông báo của sàn

Ngày 2026-12-23, nhánh feature/t53-t57-t64-a từ dc55689, mã 5ef5d45. Kiểm tra cục bộ với PostgreSQL 17 và dữ liệu giả lập.

- Migration 0035 tạo khóa duy nhất cho mỗi đối tượng và giai đoạn. Chạy lại migration thành công. Trạng thái đọc vẫn riêng theo từng tài khoản.
- Kiểm thử lớp lưu phân công với hai kiểm duyệt viên cùng nhận một hồ sơ đồng thời. Chỉ một lần ghi thành công, cả hai thấy cùng người phụ trách. Hồ sơ khác vẫn chưa có người nhận. Mất vai trò thì phân công cũ không còn hiệu lực, người còn vai trò có thể thay thế trong kiểm thử. CSKH không thể dùng khóa hồ sơ kiểm duyệt hay giả vai trò.
- Playwright dùng hai tài khoản kiểm duyệt, hai hồ sơ đã phân công sẵn và một hồ sơ trống. Lọc từng người, đã nhận, chưa nhận và tất cả. Hồi quy lọc gian hàng và quyền người mua. [Desktop](desktop.png) và [điện thoại](mobile.png).
- Chưa mở thao tác nhận, trả hay giao lại từ trình duyệt. Issue #58 và chính sách quyền chưa quy định ai được thực hiện. Không suy quyền nhận việc từ quyền xem. Kiểm thử đồng thời chạy tại lớp lưu, chưa phải hai phiên trình duyệt tự nhận.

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

ESLint, TypeScript và build đạt. Vitest đạt 117/117. Playwright đạt 10/10 trên máy tính và điện thoại.
