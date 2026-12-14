# Tác vụ nền có trạng thái và khả năng chạy lại

Các tác vụ hết hạn giữ hàng, hoàn tiền và đối soát phải có thể tiếp tục sau khi ứng dụng khởi động lại mà vẫn tránh giải phóng tồn hoặc ghi nhận khoản chi hai lần. P0 dùng Spring Scheduler để kích hoạt tác vụ, còn PostgreSQL lưu trạng thái và kết quả xử lý. Nhóm sẽ xem xét hàng đợi riêng khi cần mở rộng xử lý nền.
