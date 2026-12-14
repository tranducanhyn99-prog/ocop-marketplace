# PostgreSQL cho giao dịch và tìm kiếm P0

Sàn cần quản lý đồng thời tồn kho theo lô, chi tiết giao dịch và tìm kiếm đặc sản bằng tiếng Việt. Nhóm chọn PostgreSQL với Flyway cho dữ liệu nghiệp vụ và dùng thêm unaccent, pg_trgm cùng các chỉ mục phù hợp để tìm kiếm trong P0. Cách này giảm công việc đồng bộ một chỉ mục tìm kiếm bên ngoài trong giai đoạn đầu.
