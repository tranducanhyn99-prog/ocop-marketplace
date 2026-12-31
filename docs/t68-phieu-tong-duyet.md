# Miền Việt · Phiếu tổng duyệt T68

**Bản thử** [dev d1649ad](https://github.com/tranducanhyn99-prog/ocop-marketplace/commit/d1649adb088582f1e945a68e26d63f4b834a696c) · [PR #125](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/125) · [CI sau merge](https://github.com/tranducanhyn99-prog/ocop-marketplace/actions/runs/52441073094) · [Tiêu chí #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1) · [Biên bản #69](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/69#issuecomment-8254609144)

## Biên bản nghiệm thu ngày 31/12/2026

**Chủ dự án chấp nhận P0 và miễn phần A/B trực tiếp đổi vai trình diễn.** Hai người đã kiểm tra riêng. Không ghi nhận buổi đổi vai hoặc chữ ký nghiệm thu thay B.

| Phạm vi | Bằng chứng và giới hạn |
|---|---|
| Nền kiểm tra | A và B dùng d1649ad. Bản vá quyền Docker Linux #128 đã vào dev tại 428d563. A chạy lại 4/4 Vitest và 44/44 Playwright demo trên bản vá. [CI dev 2664f9c](https://github.com/tranducanhyn99-prog/ocop-marketplace/actions/runs/52723447062) đạt. |
| A · 29/12 | Các phiên demo trên máy tính. Lượt COD 3a9fcd95 thu riêng 230.000 đ và 320.000 đ, chưa xác nhận nhận đủ ở phiên mua. Lượt 745980c3 trả chung 550.000 đ giả lập. Lượt dc520aef kết hợp COD 230.000 đ và VietQR 320.000 đ. Hai lượt sau đã nhận đủ và đánh giá cà phê. Có nhật ký thao tác, thiếu ảnh trực tiếp ba lượt. |
| B · 30/12 | Theo [nhật ký B](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/2664f9c25f40f3b5abab2deb16cb6311d002c9f0/TV/B.md), cài sạch Linux, hai lần reset khớp 200 đơn và 10.000.000 đ, khôi phục DB và tệp riêng, Playwright 74/74 gồm T64, T66 và kiểm tra nội dung. Đã đối chiếu 14/14 báo cáo trên web, XLSX và PDF. Kỳ 01/2026 có 0 sản phẩm 3 sao do ngày nộp hồ sơ trong dữ liệu mẫu. |
| T34/T36 | [Kiểm tra bàn giao](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/2664f9c25f40f3b5abab2deb16cb6311d002c9f0/tests/evidence/TV_A/T67-T68/README.md) đạt 2/2 trên desktop và mobile mô phỏng, gồm bài viết, bán chạy và bốn liên kết điều hướng. |
| iPhone · 31/12 | Người thử xác nhận dùng Camera quét QR và mở Safari, thấy LO-1-2, Cà phê, HTX Hà Nội 1. Máy chủ trả HTTP 200 lúc 19:54:22 giờ Việt Nam. Bộ đếm PostgreSQL tăng 4 → 5. QR được tạo lại với HTTPS tạm cho cùng đường dẫn lô thực xuất COD. Đã tắt tunnel thử. Không có ảnh Safari, chưa thử toàn bộ luồng mua hàng hay QR loopback gốc trên iPhone. |

**Kết luận của A.** Đã đóng 68/68 ticket con và [Issue cha #1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1#issuecomment-8254618342) theo phạm vi chủ dự án chấp nhận. Không ghi nhận lỗi chặn còn mở trong phạm vi này. Các tích hợp riêng trên nhánh Cloudinary chưa thuộc bản dev được nghiệm thu.

## Phiếu dùng khi chạy lại

Các bảng trống bên dưới là mẫu cho lần chạy mới. Ghi **Đạt**, **Lỗi** hoặc **Chưa thử**, kèm ảnh hoặc video và tên người xác nhận. Không dùng thông tin thật hoặc chuyển tiền.

| Ngày, giờ | Người A | Người B | Máy cài mới, hệ điều hành | Điện thoại, trình duyệt | Thư mục minh chứng |
|---|---|---|---|---|---|
| | | | | | |

## 1. B dựng bản sạch theo hướng dẫn của A

Dùng PowerShell 7.4+, Git, Docker Desktop chạy Linux containers và Node 24. Mở Docker Desktop, đợi Docker Engine hoạt động. Chạy từng lệnh từ một thư mục mới, dừng nếu gặp lỗi. Chọn hai cổng trống. Ví dụ này tránh cổng 35671 và 55671 của bản cũ. Không công khai cổng DB.

```powershell
docker version
docker compose version
git clone --branch dev https://github.com/tranducanhyn99-prog/ocop-marketplace.git mien-viet-t68
Set-Location mien-viet-t68
# Giữ bản điền ngoài repo vì phiên bản ứng dụng bên dưới có trước phiếu này.
$phieu = Join-Path $HOME "T68-$(Get-Date -Format yyyyMMdd-HHmmss).md"
Copy-Item -LiteralPath docs/t68-phieu-tong-duyet.md -Destination $phieu
Write-Output $phieu
git switch --detach d1649adb088582f1e945a68e26d63f4b834a696c
git rev-parse HEAD
$env:COMPOSE_PROJECT_NAME="mv-t68-$(Get-Date -Format yyyyMMddHHmmss)"
$env:COMPOSE_FILE='compose.p0.yaml'
$env:MV_P0_APP_PORT='35681'
$env:MV_P0_DB_PORT='55681'
$env:COMPOSE_PROJECT_NAME
docker compose up -d --build --wait
docker compose exec -T app npm run db:migrate
docker compose ps
```

Ghi lại tên project, giữ cửa sổ PowerShell này cho cả buổi. Chỉ reset **project mới**. Khi không còn người đang thao tác, chạy khối sau hai lần. Sau mỗi lượt, chờ ready=true, 200 đơn và tổng thu mẫu 10.000.000 đ. Giữ ảnh kết quả từng lượt.

```powershell
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
Invoke-RestMethod http://127.0.0.1:35681/api/health/ready
docker compose exec -T db psql -U mienviet -d mienviet_p0_demo -c 'select count(*),sum(captured) from checkout_order'
```

Tạm dừng mọi thao tác ghi. Xác minh bản sao bằng lệnh sau. Script tạm dừng ứng dụng, khởi động lại và thử phục hồi vào project dùng một lần. Giữ tệp sao lưu ngoài Git.

```powershell
$backup=Join-Path $HOME "mv-t68-$(Get-Date -Format yyyyMMddHHmmss)"
./scripts/verify-demo-backup.ps1 -Project $env:COMPOSE_PROJECT_NAME -BackupDirectory $backup
```

- [ ] B tự cài thành công, ghi lại mọi điểm trong [hướng dẫn T67](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/docs/t67-demo.md) cần A giải thích.
- [ ] Sau hai reset, tổng thu và số đơn khớp. Bản sao khớp mã đơn, tổng thu và tệp riêng.
- [ ] Trước khi thử lại, lưu bằng chứng rồi mở phiên trình duyệt mới vì reset thay mã sản phẩm và phiên.

## 2. Kết nối điện thoại thật

A và B dùng cùng một ứng dụng, hai phiên độc lập. Mở http://127.0.0.1:35681 trên máy tính. Với Android, nối USB vào máy chạy Docker, chỉ cho phép gỡ lỗi trên máy tin cậy. Dùng [Chrome DevTools chuyển tiếp cổng](https://developer.chrome.com/docs/devtools/remote-debugging/local-server) từ 35681 trên điện thoại tới 127.0.0.1:35681 trên máy tính. Hoặc dùng Android SDK Platform Tools khi chỉ có một thiết bị được cấp quyền.

```powershell
adb devices
adb reverse tcp:35681 tcp:35681
```

Mở cùng URL trong Chrome trên điện thoại, thử QR ngay trên máy này. Không chuyển tiếp cổng PostgreSQL. Với iPhone cần đường kết nối thử riêng đã được phê duyệt và QR phải trỏ đúng host. Nếu chỉ dùng giả lập, ghi rõ **Chưa thử điện thoại thật**.

## 3. Đổi vai

Đăng nhập tại /tai-khoan, dùng tên dưới đây kèm @example.org và mật khẩu giả lập `MienViet-demo-2026`. Chọn vai tại /khong-gian. Các tài khoản và 12 vai có trong [kịch bản đầy đủ](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/docs/t68-tong-duyet.md).

1. **Lượt 1** A dùng demo-chuthe-1 làm quản lý HTX rồi Seller. Giới thiệu thành viên demo-thanhvien-1, sản phẩm, lô và chứng nhận. Phân biệt hồ sơ có sẵn với phần tự đăng ký, duyệt và nhập lô. B dùng demo-buyer trên điện thoại, chọn một hộp mỗi loại Dâu tây đỏ đầu mùa, Cà phê hạt rang mộc, Mật ong hoa nhãn của HTX Nông sản Vườn Sông Hồng và tuyến 6 giờ.
2. B vào /dat-hang, xem đơn dự kiến, chọn COD từng đơn. A vào /don-ban, xác nhận, tạo vận đơn, bàn giao, kiểm tra lô thực xuất rồi xác nhận giao đủ mẫu. B vào /don-hang xác nhận nhận đủ, đánh giá cà phê và quét QR. Đối chiếu theo mã đơn, tránh cộng lẫn đơn cũ.
3. **Lượt 2** đổi cả người bán và người mua. Chạy lại với VietQR chung rồi phương thức kết hợp. Mỗi lượt lưu ảnh trước khi reset. Khi trả chung chỉ dùng nút gửi kết quả mẫu. Người kiểm tra tài chính dùng demo-finance.
4. Với mỗi ngoại lệ, một người tạo tình huống, người còn lại kiểm tra kết quả. Với ca cần đồng hồ kiểm soát, chạy [T66](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/tests/evidence/TV_A/T66/README.md) trên DB test riêng trong cửa sổ PowerShell khác. Không thay giờ hệ thống. Đánh dấu rõ kết quả tự động và thủ công.

| Tiêu chí | Dấu hiệu đạt | Thực tế, người thử và bằng chứng |
|---|---|---|
| Luồng chính | HTX, liên kết, nhập lô, bán, giao, QR đúng lô, đánh giá và đối chiếu sản lượng theo thành viên | |
| COD | Hai đơn 230.000 đ và 320.000 đ, thu từng đơn | |
| Trả chung | 550.000 đ, phí 16.500 đ và phần người bán 533.500 đ | |
| Kết hợp | COD dâu 230.000 đ, VietQR 320.000 đ | |
| Tranh tồn | demo-buyer và demo-buyer-2 cùng mua 4/5 hộp Dâu tây vườn ven sông. Một đơn 920.000 đ, người còn lại tự quyết định mua 1 hộp | |
| OCOP | Chặn đơn mới và bàn giao, nhắc 12h, CSKH 24h, hủy 48h. Phản hồi thì dừng nhắc. Đơn đang giao tiếp tục, giữ lịch sử | |
| Ngoài vùng | Đổi tuyến 36h, dâu ở lại giỏ, tổng 320.000 đ. Chặn nếu chỉ còn dâu | |
| Hủy | Sau xác nhận và tạo vận đơn, trước bàn giao chỉ hoàn dâu 230.000 đ một lần. Đơn còn lại tiếp tục. Chặn tự hủy sau bàn giao | |
| Thu hồi | Cách ly LO-THU-HOI-A, truy đúng đơn và QR. LO-THU-HOI-B không bị ảnh hưởng | |
| Phân quyền | Không xem chéo shop, tệp, giấy tờ hoặc báo cáo. Kiểm tra liên kết HTX thứ hai, khác tỉnh và cảnh báo bán trùng | |
| Thời hạn và lặp | Thử hai bên mốc hạn, gửi lặp không đổi tồn hoặc tiền hai lần. Hàng 500.000 đ, phí giao 30.000 đ, hoàn hàng 100.000 đ, hoa hồng 12.000 đ | |
| Dữ liệu | 10 HTX, 5 cơ sở độc lập, 90 sản phẩm, 10 địa phương, 200 đơn và đủ 12 vai kể cả khách | |
| T34/T36 | Tạo, duyệt, công bố và ẩn bài. Đối chiếu bán chạy với đơn hoàn tất, thử bốn liên kết điều hướng | |

## 4. Kiểm tra 14 báo cáo

Lưu bằng chứng và kết thúc các lượt đặt hàng trước khi reset. Dùng lại cửa sổ PowerShell của bước 1.

```powershell
npm ci
$env:APP_ENV='demo'
$env:POSTGRES_DB='mienviet_p0_demo'
$env:POSTGRES_PORT=$env:MV_P0_DB_PORT
$env:DATABASE_URL="postgresql://mienviet:mienviet_local@127.0.0.1:$env:POSTGRES_PORT/mienviet_p0_demo"
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
node --import tsx scripts/demo-reports.ts
```

Chạy script báo cáo đúng một lần sau reset. Mở /bao-cao. A đọc bảng, B đối chiếu Excel và PDF với cùng vai, bộ lọc và kỳ. Đổi vai khi chuyển nhóm. Kỳ 01/2026 là 01–31/01/2026. Ngày chạy theo giờ Việt Nam. [Ảnh và số dòng tham khảo](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/tests/evidence/TV_A/T67-T68/README.md).

| Tài khoản | Báo cáo | Kỳ | Màn hình | Excel | PDF | Ghi chú |
|---|---|---|---|---|---|---|
| demo-admin | Tổng quan | 01/2026 | | | | |
| demo-admin | Đơn hàng | 01/2026 | | | | |
| demo-admin | OCOP | 01/2026 | | | | |
| demo-admin | Địa phương | 01/2026 | | | | |
| demo-admin | Truy xuất và thu hồi | Ngày chạy | | | | |
| demo-admin | Vận chuyển | 01/2026 | | | | |
| demo-admin | Vi phạm | Ngày chạy | | | | |
| demo-admin | Nhật ký | Ngày chạy | | | | |
| demo-finance | Doanh thu | 01/2026 | | | | |
| demo-finance | Đối soát | 01/2026 | | | | |
| demo-finance | Hiệu quả HTX | 01/2026 | | | | |
| demo-finance | Thành viên | 01/2026 | | | | |
| demo-warehouse | Tồn kho | 01/2026 | | | | |
| demo-support | Hậu mãi | Ngày chạy | | | | |

## 5. Kết thúc và bàn giao

- Lưu ảnh đã che thông tin riêng, ghi từng lỗi theo mẫu bên dưới. Không đính kèm mật khẩu, tệp .env, dump hoặc phiên đăng nhập.
- Nếu dùng ADB, chạy `adb reverse --remove tcp:35681`, tắt gỡ lỗi USB sau buổi thử. Dùng `docker compose stop` để dừng project thử và giữ dữ liệu.
- Gửi kết quả vào [#69](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/69). A và B ghi riêng nhật ký, đối chiếu [#1](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1). Chưa đánh dấu hoàn tất nếu còn thiếu tiêu chí hoặc lỗi chặn.

| Mã lỗi | Thiết bị, vai | Cách lặp lại | Mong đợi | Thực tế | Ảnh | Người sửa, kết quả thử lại |
|---|---|---|---|---|---|---|
| | | | | | | |

**Kết luận của A** …

**Kết luận của B** …

**Tiêu chí còn thiếu, lỗi chặn và lịch thử lại** …
