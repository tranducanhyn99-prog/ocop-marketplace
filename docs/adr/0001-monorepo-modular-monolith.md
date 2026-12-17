# Một ứng dụng Next.js chia theo mô-đun

Áp dụng cho P0 theo [đặc tả đã cập nhật](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1). [T03](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) xác nhận đường kết nối Next.js → Drizzle → PostgreSQL.

Quyết định trước Phase 1 này thay thế phương án hai ứng dụng trong cùng repository. P0 dùng một ứng dụng Next.js App Router chạy Node.js, TypeScript và npm để nhóm hai người chỉ phải khởi động và bàn giao một ứng dụng. Kho, đặt hàng, thanh toán và đối soát vẫn là các mô-đun phía server dùng PostgreSQL để giữ giao dịch nhất quán. Route Handlers dành cho API HTTP có hợp đồng OpenAPI; trang server gọi trực tiếp mô-đun thay vì tự gọi HTTP.
