# Tác vụ nền có trạng thái và khả năng chạy lại

Các tác vụ hết hạn giữ hàng, hoàn tiền và đối soát phải có thể tiếp tục sau khi ứng dụng khởi động lại mà vẫn tránh giải phóng tồn hoặc ghi nhận khoản chi hai lần. P0 dùng lệnh TypeScript riêng, triển khai khi ticket tương ứng cần; không đặt timer trong tiến trình web. Demo có thể gọi lệnh thủ công, còn vận hành tự động đặt lịch bên ngoài ứng dụng web. PostgreSQL lưu trạng thái và kết quả xử lý để chạy lại không tạo hiệu lực lần hai. Nhóm sẽ xem xét hàng đợi riêng khi cần mở rộng xử lý nền.
