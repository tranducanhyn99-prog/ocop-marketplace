# Miền Việt

*Tinh hoa địa phương, kết nối mọi miền*

Miền Việt là đồ án sàn thương mại điện tử kết nối người mua với hợp tác xã (HTX) và đơn vị trực tiếp sản xuất đặc sản địa phương. Người mua có thể kiểm tra chứng nhận OCOP, xem nguồn gốc theo lô và biết trước mỗi lần nhận hàng sẽ phải trả bao nhiêu.

[Đặc tả và phân công](SPEC.md) · [Tiến độ A](TV/A.md) · [Tiến độ B](TV/B.md) · [GitHub Issues](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1)

## Bắt đầu cùng nhóm

Hai thành viên cùng làm full-stack theo tính năng. Mỗi người phụ trách 34 ticket trong 10 phase và review phần của người còn lại.

| Thành viên | Việc có thể bắt đầu ngay | Kết quả đầu tiên | Nhật ký |
| --- | --- | --- | --- |
| A | [T01 · Thiết kế nhận diện Miền Việt](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/2) | Bộ thành phần để hai người dùng chung khi thiết kế | [TV/A.md](TV/A.md) |
| B | [T03 · Khởi tạo ứng dụng và Docker](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) | Trang kiểm tra kết nối Next.js → PostgreSQL | [TV/B.md](TV/B.md) |

1. Đọc [quy tắc làm việc](SPEC.md#quy-tắc-làm-việc) và chọn ticket đã hết phụ thuộc. Kiểm tra mục **Blocked by** trên GitHub trước khi nhận.
2. Tự nhận Issue con bằng tài khoản GitHub của mình. Ghi nhánh, mục tiêu và trạng thái vào nhật ký cá nhân.
3. Thực hiện trọn tính năng, kiểm thử và gửi người còn lại review. Cập nhật kết quả và việc tiếp theo trong nhật ký trước khi bàn giao.

## Quy tắc nhánh Git

Đồng bộ và làm việc từ `dev`. Đẩy mã nguồn và tài liệu lên `origin/dev`. Pull request của từng ticket cũng chọn `dev` làm nhánh đích.

**Không push trực tiếp lên `main`.** Chỉ merge PR từ `dev` của chính repo này sau khi [kiểm tra nguồn PR](.github/workflows/main-pr-source.yml) và CI đạt. Theo [quy trình review](SPEC.md#nhánh-kiểm-thử-và-review), người merge cần ít nhất một người khác duyệt, trừ khi người trực tiếp merge là chủ repo `tranducanhyn99-prog`.

Chủ repo có thể tự merge trên GitHub hoặc dùng [lệnh PowerShell](scripts/merge-dev-to-main.ps1) với GitHub CLI đã đăng nhập. Thay `70` bằng số PR thực tế. Lệnh đầu chỉ kiểm tra, lệnh sau thực hiện merge.

```powershell
./scripts/merge-dev-to-main.ps1 -Number 70
./scripts/merge-dev-to-main.ps1 -Number 70 -Merge
```

Khi chưa bật bảo vệ nhánh trên GitHub, nhóm tự thực hiện quy tắc review. Lệnh PowerShell chỉ kiểm soát thao tác qua lệnh đó. Hook `pre-push` cục bộ chỉ chặn push trực tiếp tại bản sao đã cài.

## Chạy nền ứng dụng Phase 1

Cần Node.js 24, npm và Docker Compose. Không cần tài khoản Cloudinary. Dùng file `.env.local` riêng, không commit cấu hình chứa bí mật.

```bash
npm ci
test -f .env.local || cp .env.example .env.local
docker compose -p mienviet-dev --env-file .env.example up -d --wait
npm run db:migrate
npm run db:seed
npm run dev
```

Mở <http://localhost:3000/technical> hoặc gọi `curl -i http://localhost:3000/api/health/ready`. API trả `200` khi đọc được bản ghi giả lập và `503` nếu PostgreSQL hoặc bản ghi chưa sẵn sàng. Xem [OpenAPI](docs/openapi.yaml). Có thể dừng DB với `docker compose -p mienviet-dev --env-file .env.example stop db` để kiểm tra ca lỗi, rồi khởi động lại bằng lệnh `up` ở trên.

## Bản demo P0

HTX đăng ký gian hàng, liên kết thành viên, công bố sản phẩm và nhập lô. Người mua tìm đặc sản, đặt hàng, nhận hàng và quét QR. HTX đối chiếu doanh thu từng thành viên từ lô thực xuất.

Ví dụ, khách mua dâu tây, cà phê và mật ong của cùng một HTX. Dâu tây cần giao nhanh nên được tách thành đơn 230.000 đồng. Hai mặt hàng còn lại giao chung với giá 320.000 đồng. Khách có thể trả trực tuyến một lần 550.000 đồng hoặc thanh toán riêng từng đơn. P0 dùng dữ liệu và dòng tiền mô phỏng.

## Tra cứu tài liệu

| Khi cần | Mở |
| --- | --- |
| Xem phạm vi, người phụ trách, phụ thuộc và điều kiện hoàn thành | [SPEC.md](SPEC.md) |
| Xem 36 lượt phối hợp giữa hai thành viên | [Kế hoạch song song](docs/ke-hoach-p0-hai-thanh-vien.md) |
| Tra quy tắc kinh doanh và giới hạn P0/P1 | [Phạm vi MVP](docs/pham-vi-mvp.md) và [thuật ngữ](GLOSSARY.md) |
| Thiết kế màn hình hoặc chuẩn bị trình diễn | [Nhận diện, giao diện và kịch bản demo](docs/thiet-ke-va-ke-hoach-trien-khai.md) |
| Làm việc với Next.js full-stack, Drizzle, PostgreSQL và Docker | [Kiến trúc hệ thống](docs/kien-truc-he-thong.md) và [các quyết định kiến trúc](docs/adr/) |
| Tìm căn cứ cho yêu cầu nghiệp vụ | [Tài liệu khảo sát](docs/khao-sat-ocop/00-doc-truoc.md) |
