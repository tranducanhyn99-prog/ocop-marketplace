# T67 · Chạy Miền Việt cục bộ

Dùng Docker Desktop với Linux containers và Docker Compose v2.24 trở lên. Cần mạng khi lấy image và cài gói. Chỉ dùng dữ liệu mô phỏng, đăng nhập demo và cổng loopback. Không dùng tệp .env cá nhân. Dùng một bản sao mới của nhánh tích hợp có T67 và T68. Các lệnh dưới đây chạy ở gốc dự án trong cùng cửa sổ PowerShell 7.4 trở lên.

## Danh mục và VietQR sau khi khởi tạo

Mỗi lần đặt lại dữ liệu P0, sáu danh mục gốc được nạp lại theo thứ tự của migration 0019. Người bán kiểm tra tại **Sản phẩm bản nháp → Danh mục chính**. Không đặt lại DB đang sử dụng để thử tính năng này.

VietQR chạy ngoại tuyến, dùng mã ngân hàng giả `000000` và tài khoản mẫu `DEMO0001`. Có thể đặt `MV_VIETQR_DEMO_ACCOUNT` bằng DEMO kèm 4–12 chữ số trước khi khởi động. Giá trị khác trở về mặc định. Không dùng ứng dụng ngân hàng, không chuyển tiền. Mã dùng cấu trúc [VietQR chuyển khoản](https://kiemtrabank.com/documents/QR_Format_T%26C_v1.0_VN_092021.pdf), không gọi API ngân hàng.

Người mua chọn trả chung hoặc từng đơn, mở **Đơn của tôi**, kiểm tra số tiền và nội dung 25 ký tự của từng khoản rồi gửi kết quả mẫu. Nội dung là mã tham chiếu UUID biểu diễn ở cơ số 36. Quét QR không tự ghi nhận tiền. Ảnh QR ngừng phục vụ khi đã thu, hết hạn hoặc không còn đơn chờ thanh toán.

## Khởi động

Chọn tên project mới và hai cổng trống. Kiểm tra bằng `docker compose ls -a` trước khi dùng lại tên. Không chạy reset trên phiên người khác đang trình diễn.

```powershell
$env:COMPOSE_PROJECT_NAME='mv-rehearsal'
$env:COMPOSE_FILE='compose.p0.yaml'
$env:MV_P0_APP_PORT='35671'
$env:MV_P0_DB_PORT='55671'
docker compose up -d --build --wait
docker compose exec -T app npm run db:migrate
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
$base="http://127.0.0.1:$env:MV_P0_APP_PORT"
Invoke-RestMethod "$base/api/health/ready"
```

Dừng tại lệnh lỗi. Chờ `ready=true` rồi mở [tìm kiếm](http://127.0.0.1:35671/tim-kiem?q=com). Nếu cổng bị chiếm, đổi cổng tương ứng trong phiên rồi chạy lại khối lệnh. Nếu readiness trả 503, kiểm tra `docker compose ps`, `docker compose logs --tail 40 db app`, DB và migration. Để diễn tập sự cố khi không có người dùng, dừng DB bằng `docker compose stop db`, kiểm tra mã 503 rồi chạy `docker compose up -d --wait db` và kiểm tra lại 200.

Lệnh reset ở trên thay thế dữ liệu nghiệp vụ và phục hồi tệp mẫu cố định trong volume riêng. Sau reset hãy mở cửa sổ riêng tư mới vì phiên cũ và mã sản phẩm đã thay đổi. Dừng bằng `docker compose down` để giữ hai volume. Lần sau dùng lại đúng tên project và cổng, chạy `docker compose up -d --wait` để tiếp tục, không cần reset.

## Sao lưu và kiểm tra phục hồi

Dừng thao tác trong trình duyệt và mọi tác vụ ghi. Đặt thư mục mới ở ngoài Git, chỉ cho người trình diễn truy cập.

```powershell
$backup=Join-Path $HOME "mv-demo-$(Get-Date -Format yyyyMMdd-HHmmss)"
./scripts/verify-demo-backup.ps1 -Project $env:COMPOSE_PROJECT_NAME -BackupDirectory $backup
```

Script tạm dừng app, xuất DB và thư mục riêng rồi bật lại app. Nó phục hồi sang project có tên ngẫu nhiên, kiểm tra số đơn, tổng thu, danh sách mã đơn và SHA-256 của tệp mẫu, sau đó xóa riêng project kiểm tra. Giữ cặp `demo.dump` và `demo-private.tar.gz` cùng nhau. Nếu lỗi, kiểm tra hai tệp và readiness trước khi dùng. Không đưa bản sao lên Git.

Muốn dùng lại bản sao, mở một project **mới** với cổng trống, cùng phiên bản mã và thư mục sao lưu tin cậy. Không chạy reset sau restore. Nếu gián đoạn, dừng và dùng project trống khác.

```powershell
$env:COMPOSE_PROJECT_NAME="mv-restore-$(Get-Date -Format yyyyMMddHHmmss)"
$env:MV_P0_APP_PORT='35673'
$env:MV_P0_DB_PORT='55673'
docker compose up -d --wait db
docker compose cp "$backup/demo.dump" db:/tmp/demo.dump
docker compose exec -T db pg_restore -U mienviet -d mienviet_p0_demo --exit-on-error --no-owner /tmp/demo.dump
docker compose build app
docker compose run --rm --no-deps -T -v "${backup}:/backup:ro" app tar -C /app -xzf /backup/demo-private.tar.gz
docker compose up -d --wait app
Invoke-RestMethod "http://127.0.0.1:$env:MV_P0_APP_PORT/api/health/ready"
```

## Kiểm thử trên máy chạy Compose

Cần Node 24 và Chromium. Khối sau chỉ trỏ tới DB demo. Chạy trên project dùng riêng vì Playwright reset nhiều lần. Nếu máy đã có Chrome có thể đặt `PLAYWRIGHT_CHROMIUM_EXECUTABLE` trỏ đến chrome.exe và bỏ bước cài Chromium.

```powershell
npm ci
npx playwright install chromium
$env:APP_ENV='demo'
$env:POSTGRES_DB='mienviet_p0_demo'
$env:POSTGRES_PORT=$env:MV_P0_DB_PORT
$env:PLAYWRIGHT_PORT=$env:MV_P0_APP_PORT
$env:MV_P0_EXTERNAL='1'
$env:DATABASE_URL="postgresql://mienviet:mienviet_local@127.0.0.1:$env:POSTGRES_PORT/mienviet_p0_demo"
node --import tsx scripts/benchmark-p0.mjs
npx playwright test --config=playwright.demo.config.ts --workers=1
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
```

Lệnh benchmark dùng một lần làm nóng và 30 lượt mỗi trang. Giỏ có hàng phải hiện ba dòng tạm tính, báo cáo phải có ít nhất một dòng. Kết quả đo và bước kiểm tra tiếp theo ở [biên bản T67–T68](../tests/evidence/TV_A/T67-T68/README.md).

## Nếu cần diễn tập trên VPS Linux

Chưa triển khai. Dùng máy tách biệt, Docker Engine và Compose. Giữ app và PostgreSQL trên loopback. Với bản demo ưu tiên đường hầm SSH, giới hạn người truy cập. Trước khi cân nhắc tên miền riêng cần thay mật khẩu demo, tắt OTP thử, cô lập thao tác reset và giới hạn truy cập ở Nginx. Không dùng nguyên cấu hình mô phỏng để phục vụ công khai.

Khi có phê duyệt triển khai, cài chứng thư TLS cho tên miền, cấu hình Nginx trên 443 chuyển tiếp tới cổng app cục bộ, chuyển đúng Host và X-Forwarded-Proto, đặt MV_HTTPS=1 và MV_PUBLIC_ORIGIN theo URL HTTPS đã duyệt. Kiểm tra nginx -t trước khi reload, kiểm tra chuyển HTTP sang HTTPS, hạn chứng thư, cookie Secure, QR, readiness và phục hồi cả hai volume. Không cho Nginx đọc thư mục riêng hoặc mở cổng DB.
