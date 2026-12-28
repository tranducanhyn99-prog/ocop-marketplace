# T36 · Bằng chứng trình duyệt ngày 2026-12-23

Chạy trên PostgreSQL 17 test riêng (cổng 55444 do 55441 đã có container của worktree khác), migration và seed; Next.js production cổng 3146; Chromium hệ thống. Fixture chỉ dùng dữ liệu giả lập. `PLAYWRIGHT_PORT` cho phép chọn cổng ứng dụng khác với mặc định 3100.

| Trường hợp | Desktop | Mobile | Kết quả |
| --- | --- | --- | --- |
| Trang chủ không có sản phẩm, bài viết hoặc đơn; các liên kết khám phá | [Ảnh](trang-chu-rong-desktop.png) | [Ảnh](trang-chu-rong-mobile.png) | Không có thẻ mùa vụ, OCOP, bán chạy hoặc bài viết giả; kiểm tra đích điều hướng. |
| OCOP còn hiệu lực | [Ảnh](ocop-con-han-desktop.png) | [Ảnh](ocop-con-han-mobile.png) | Sản phẩm công bố có liên kết đúng ở khối OCOP. |
| OCOP hết hạn | [Ảnh](ocop-het-han-desktop.png) | [Ảnh](ocop-het-han-mobile.png) | Sản phẩm hết chứng nhận không xuất hiện trong danh mục trang chủ. |
| Địa chỉ được hỗ trợ | [Ảnh](dia-chi-ho-tro-desktop.png) | [Ảnh](dia-chi-ho-tro-mobile.png) | Tìm từ trang chủ với tuyến và tồn đủ điều kiện trả sản phẩm. |
| Địa chỉ không hỗ trợ | [Ảnh](dia-chi-khong-ho-tro-desktop.png) | [Ảnh](dia-chi-khong-ho-tro-mobile.png) | Không trả sản phẩm và hiển thị không tìm thấy. |

`tests/e2e/t36-navigation.spec.ts` và `tests/e2e/t36-home.spec.ts`: 6/6 đạt; `tests/e2e/phase-4.spec.ts`: 2/2 đạt, gồm tìm sản phẩm và giữ SKU/số lượng đến giỏ. Build và lint đạt. Ca dữ liệu trống cần DB test mới; test tự bỏ qua ca này nếu DB đã có sản phẩm, bài viết hoặc đơn. Chạy nó trước các bộ tạo fixture khác, với `--workers=1`. Ảnh giỏ và trang chủ trước đó vẫn giữ tại đây. Chưa có review A; PR #118 còn nháp và phụ thuộc PR #111.

## Phản hồi review A · 2026-12-26

Sau khi ghép head #111 `8602533`, chạy PostgreSQL 17 riêng trên cổng tạm 32770, migration và build; lint đạt. `t36-navigation.spec.ts --workers=1` chạy trước trên DB trống đạt 4/4 desktop/mobile, sau đó `t36-home.spec.ts` và `phase-4.spec.ts` đạt 4/4. Các ảnh trên đã cập nhật từ lượt này. `npm test -- tests/best-sellers.test.ts` đạt 2/2: bán 10 trả 2 xếp sau bán 9, không trừ hai lần khi có nhiều bản ghi hoàn, trả hết và lọc OCOP còn hiệu lực 3–5 sao. Chưa chạy lại toàn bộ Vitest. PR #111 và Issue #35 còn mở; chờ A review lại và CI.

## Phản hồi review A · 2026-12-27

Chân trang mở FAQ và trang liên hệ mô phỏng; nhập nội dung rồi xem trước tại chỗ, không gửi dữ liệu. Thanh dưới không che liên kết trên điện thoại. Ảnh liên hệ: [desktop](lien-he-mo-phong-desktop.png), [mobile](lien-he-mo-phong-mobile.png).

PostgreSQL 17 riêng cổng 55536, DB mới chỉ migration, Chromium hệ thống và server cổng 36536: `t36-navigation.spec.ts --workers=1` đạt 4/4, gồm cả hai ca DB trống không bỏ qua; sau đó `t36-home.spec.ts` và `phase-4.spec.ts --workers=1` đạt 4/4. Lint và build đạt. #111 vẫn mở, PR #118 giữ base T34; kiểm thử cuối trên dev chờ #111 hợp nhất.
