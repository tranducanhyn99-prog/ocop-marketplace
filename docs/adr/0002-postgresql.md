# PostgreSQL cho giao dịch và tìm kiếm P0

Sàn cần quản lý đồng thời tồn kho theo lô, chi tiết giao dịch và tìm kiếm đặc sản bằng tiếng Việt. Nhóm chọn PostgreSQL với Drizzle ORM/Kit cho dữ liệu nghiệp vụ (thay công cụ migration đã chọn trước đó) và dùng thêm unaccent, pg_trgm cùng các chỉ mục phù hợp để tìm kiếm trong P0. Cách này giảm công việc đồng bộ một chỉ mục tìm kiếm bên ngoài trong giai đoạn đầu. Migration quản lý lược đồ; lệnh seed riêng tạo bản ghi kiểm tra. Reset demo chỉ được chạy khi cả cấu hình môi trường và tên cơ sở dữ liệu đều khớp demo.
