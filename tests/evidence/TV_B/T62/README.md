# T62 · Kiểm thử báo cáo trên trình duyệt

Ngày 2026-12-23, PostgreSQL 17 riêng `mienviet_test` cổng 55443; máy chủ Playwright cổng 31462. Migration và seed thành công. Lệnh sau chạy Chromium trên desktop và mobile (2/2 đạt):

```sh
TEST_DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55443/mienviet_test DATABASE_URL=postgresql://mienviet:mienviet_local@127.0.0.1:55443/mienviet_test PLAYWRIGHT_PORT=31462 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/google-chrome npm run test:e2e -- tests/e2e/phase-9.spec.ts --workers=1
```

Fixture giả: 500.000 đồng tiền hàng, hoàn 100.000 đồng từ lô của thành viên thứ hai; hoa hồng còn 12.000 đồng, đóng góp ròng hai thành viên lần lượt 300.000 và 100.000 đồng. [Desktop](desktop.png) · [Mobile](mobile.png). Kiểm thử tải XLSX và PDF qua liên kết cho cả sáu loại, kiểm tra chữ ký tệp và tên, vai trò tài chính/kho/HTX/CSKH, từ chối tải trái quyền, ngày và định dạng sai. Tệp được kiểm tra chữ ký chứ chưa tự động đọc lại nội dung XLSX/PDF; giá trị được đối chiếu trên giao diện và Vitest.

T60 #61 đang mở, PR này dựa trên #108; cần A review và kiểm tra lại cùng tám báo cáo vận hành trước nghiệm thu 14 báo cáo. Không ghi nhận review hoặc đóng Issue.
