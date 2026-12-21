# Minh chứng Phase 4–6 · Thành viên B

Dữ liệu giả lập từ PostgreSQL test. Minh chứng phản ánh các luồng đã làm, không xác nhận hoàn thành toàn bộ ba phase.

| Luồng | Bằng chứng |
| --- | --- |
| Vùng giao, FEFO, bộ lọc, chia sẻ và OCOP | [Video desktop](vung-giao-va-bo-suu-tap-desktop.webm) · [video mobile](vung-giao-va-bo-suu-tap-mobile.webm) · [FEFO](tuyen-giao-fefo-desktop.png) · [bộ lọc mobile](tim-kiem-bo-loc-mobile.png) · [OCOP mobile](san-pham-ocop-mobile.png) · [log](playwright-vung-giao-bo-suu-tap.log) |
| Nhiều SKU → duyệt công bố → kho → truy xuất | [Video desktop](luong-san-pham-kho-truy-xuat-desktop.webm), [video mobile](luong-san-pham-kho-truy-xuat-mobile.webm), ghi bằng Chrome qua Playwright. |
| Chống bán trùng (T23) | [Video desktop](chan-ban-trung-desktop.webm) · [video mobile](chan-ban-trung-mobile.webm) · [phân xử](phan-xu-ban-trung-desktop.png) · [chặn mở bán lại](chan-mo-ban-trung-mobile.png) · [log](playwright-ban-trung.log) |
| Xác nhận và rút liên kết từng sản phẩm | [Desktop](lien-ket-san-pham-desktop.png) · [mobile](lien-ket-san-pham-mobile.png) |
| Kho sau khi cách ly | [Desktop](kho-cach-ly-desktop.png) · [mobile](kho-cach-ly-mobile.png) |
| Cảnh báo lô công khai | [Desktop](truy-xuat-desktop.png) · [mobile](truy-xuat-mobile.png) |
| Mã QR SVG của lô | [Desktop](ma-qr-desktop.png) · [mobile](ma-qr-mobile.png) |
| Tìm kiếm danh mục đã duyệt | [Desktop](tim-kiem-desktop.png) · [mobile](tim-kiem-mobile.png) |

[Log Playwright](playwright-luot-moi.log): 16 lượt đạt; 39 Vitest, lint và build cũng đạt. Chrome MCP mở trang bị timeout ở lượt này, nên video và ảnh mới lấy từ Playwright, không ghi nhận là Chrome MCP. Chưa thử quét bằng thiết bị vật lý; QR trong lần test trỏ vào ứng dụng cục bộ.
