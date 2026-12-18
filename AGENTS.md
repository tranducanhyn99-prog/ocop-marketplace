# Miền Việt · Hướng dẫn cho agent

Chỉ áp dụng cho dự án `tranducanhyn99-prog/ocop-marketplace` trong thư mục chứa tệp này và các thư mục con. Giữ hướng dẫn tại gốc dự án. Không sao chép vào cấu hình toàn cục hay dự án khác.

## Trước khi làm việc

- Đọc [README.md](README.md) để nắm mục tiêu và [SPEC.md](SPEC.md) để xác định phase, ticket, người phụ trách và tiêu chí hoàn thành. Kiểm tra nhánh hiện tại và thay đổi chưa commit. Giữ nguyên công việc đang làm của người khác.
- Dùng [Issue cha #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1) và các Issue con để theo dõi P0. Tra đúng liên kết trong SPEC vì mã ticket và số Issue khác nhau, ví dụ T07 là #8.
- Với thay đổi nghiệp vụ, đối chiếu [phạm vi MVP](docs/pham-vi-mvp.md), [GLOSSARY.md](GLOSSARY.md) và [quyết định kiến trúc](docs/adr/). Dùng chung một ngữ cảnh nghiệp vụ theo [hướng dẫn domain](docs/agents/domain.md). Khi đề xuất thay đổi ADR, nêu rõ quyết định bị ảnh hưởng và lý do.
- Trước lần ghi đầu tiên lên GitHub trong phiên, chạy `gh repo view --json nameWithOwner` và kiểm tra đúng repo. Làm theo [hướng dẫn GitHub Issues](docs/agents/issue-tracker.md) và [năm nhãn triage](docs/agents/triage-labels.md).

## Nhận và triển khai ticket

1. Đọc Issue con, nhận xét, tiêu chí nghiệm thu và mục **Blocked by**. Bắt đầu triển khai khi các Issue chặn đã đóng. Xác nhận đúng người phụ trách trước khi gán tài khoản. A và B là ký hiệu thành viên, không phải tên tài khoản GitHub.
2. Mỗi người phụ trách một ticket triển khai tại một thời điểm, từ giao diện đến API, dữ liệu và kiểm thử. A review cho B và ngược lại. Tra [kế hoạch phối hợp](docs/ke-hoach-p0-hai-thanh-vien.md) khi hai người làm song song.
3. Theo [kiến trúc hệ thống](docs/kien-truc-he-thong.md). Khi hai phần việc giao nhau, thống nhất hợp đồng OpenAPI, dữ liệu mẫu, trạng thái lỗi và thứ tự migration Drizzle trước khi triển khai.
4. Với giao diện, giữ [nhận diện và bố cục Miền Việt](docs/thiet-ke-va-ke-hoach-trien-khai.md). Ưu tiên điện thoại, kiểm tra cả máy tính. Có thể dùng bản chạy bằng code để review. Stitch là tùy chọn.
5. P0 dùng hồ sơ, giao dịch và dòng tiền giả lập có ghi nhãn. Kiểm tra quyền truy cập theo vai trò, gian hàng và HTX. Giữ giấy tờ riêng tư và thông tin đơn hàng khỏi trang QR công khai.

## Kiểm thử và review

- Với mã nguồn, áp dụng TDD. Viết kiểm thử cho hành vi mong đợi, xác nhận lỗi, triển khai rồi chạy lại. Kiểm tra thêm trường hợp lỗi hoặc vượt quyền phù hợp.
- Dùng Vitest cho logic và tích hợp, React Testing Library cho component tương tác, Playwright cho luồng đầu cuối. Kiểm tra tranh chấp tồn, giao dịch lặp và thời hạn qua API với PostgreSQL thật (service container trên CI).
- Chạy các bước build, lint và test phù hợp đã có trong dự án. Ghi rõ kết quả, bước chưa chạy được và nguyên nhân. Với nguyên mẫu, cung cấp cách mở và các thao tác cần kiểm tra.
- Người review chạy lại luồng chính và ít nhất một ngoại lệ phù hợp. Ghi bằng chứng trên PR hoặc Issue. Không ghi nhận thay cho thành viên khác khi họ chưa review.

## Git và phát hành

- Đồng bộ `dev` với `origin/dev` trước khi tạo nhánh ticket `feature/tNN-mo-ta-ngan`. Mở PR nháp vào `dev` và dùng [mẫu mô tả pull request](SPEC.md#mô-tả-pull-request). Ghi đúng Issue con, hành vi thay đổi, cách thử và kết quả thực tế. Không dùng từ khóa đóng Issue cha #1.
- Trước khi commit, kiểm tra danh sách tệp và diff đã chọn. Chỉ đưa vào thay đổi thuộc nhiệm vụ. Loại trừ bí mật, cấu hình cá nhân, hồ sơ thật, bài tập, tệp chuyển đổi và tài liệu học phần ngoài dự án.
- Đích push tích hợp cho mã nguồn và tài liệu là `origin/dev`. Kiểm tra remote, nhánh nguồn và nhánh đích trước khi push. Nếu `dev` đã thay đổi, đồng bộ và kiểm thử lại.
- **Không push trực tiếp lên `main`.** Chỉ cập nhật `main` qua PR từ `dev` của chính repo này khi [kiểm tra nguồn](.github/workflows/main-pr-source.yml) và CI đạt. Yêu cầu push thông thường không cho phép merge vào `main`.
- Cần ít nhất một phê duyệt độc lập, trừ khi chính chủ repo `tranducanhyn99-prog` (GitHub ID `289133909`) thực hiện merge PR `dev` → `main`. Xác minh người merge, không suy ra quyền từ tác giả PR. Ngoại lệ không áp dụng cho review ticket vào `dev`, kiểm tra nguồn hay CI.
- [Lệnh tự merge của chủ repo](scripts/merge-dev-to-main.ps1) mặc định chỉ kiểm tra. Chỉ dùng `-Merge` khi người dùng yêu cầu merge PR cụ thể. Không dựa vào hook cục bộ để kết luận GitHub đã bảo vệ nhánh.

## Ghi tiến độ và bàn giao

- Khi nhận ticket P0, kết thúc phiên, gặp vướng mắc, gửi hoặc nhận review và hoàn thành, cập nhật dòng ticket trong [TV/A.md](TV/A.md) hoặc [TV/B.md](TV/B.md) theo người phụ trách. Thêm dòng mới vào nhật ký theo ngày, giữ lịch sử cũ.
- Dùng trạng thái trong [SPEC.md](SPEC.md#ghi-tiến-độ). Ghi ngày `YYYY-MM-DD` theo giờ Việt Nam, mã ticket, kết quả thực tế, bằng chứng, vướng mắc và bước tiếp theo. Người review ghi hoạt động trong nhật ký của mình. Khi bàn giao, cập nhật Issue, SPEC và cả hai nhật ký.
- Chỉ đánh dấu **Hoàn tất** khi đủ [điều kiện nghiệm thu](SPEC.md#điều-kiện-hoàn-thành-ticket), đã ghi kết quả và xác minh đúng Issue con đã đóng. Nếu còn chờ review, giữ trạng thái **Chờ review**.
- Với công việc chung ngoài ticket, không tự thay đổi tiến độ A/B. Khi báo cáo, phân biệt rõ thay đổi cục bộ, commit, push và merge.
