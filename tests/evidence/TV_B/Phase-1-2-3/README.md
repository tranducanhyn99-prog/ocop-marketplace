# Minh chứng Phase 1–3 · Thành viên B

Dữ liệu trong ảnh, video và kiểm thử đều là giả lập. Đây là bằng chứng kỹ thuật, không thay thế phê duyệt PR.

| Phase | Minh chứng |
| --- | --- |
| 1 | [Giỏ hàng desktop](phase-1-cart-desktop.png), [mobile](phase-1-cart-mobile.png); log kiểm tra retry và readiness. Reset kỹ thuật khôi phục bản ghi, cho kết quả giống nhau khi lặp và từ chối ba cấu hình ngoài demo. |
| 2 | [Phạm vi nhân viên kho](phase-2-scoped-role-mobile.png), [địa chỉ và điện thoại đã xác minh](phase-2-verified-contact-desktop.png); log kiểm tra thay đổi vai trò, thu hồi, quyền chéo, địa chỉ và OTP. |
| 3 | [Hồ sơ Producer](producer-membership-mobile.png), [trang HTX mobile sau sửa tràn ảnh](cooperative-public-mobile.png), [desktop](cooperative-public-desktop.png). [Video Chrome MCP](chrome-mcp-phase-03.mp4) và ảnh [HTX](chrome-mcp-htx.png), [gian hàng](chrome-mcp-gian-hang.png) là bản ghi trước sửa ảnh mobile. |

[Log Playwright](playwright.log): 12 lượt đạt (desktop/mobile), chạy trên PostgreSQL test thật. Cũng đã chạy migration, seed, lint, build và 38 test Vitest. Xem [README của dự án](../../../../README.md) để chạy lại.
