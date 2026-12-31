# Miền Việt · Hướng dẫn B tổng duyệt T68 cùng A

**Dành cho B (apase95) và A · Bản thử d1649adb088582f1e945a68e26d63f4b834a696c**

Mục tiêu là B tự dựng bản sạch, hai người thực hành trên cùng một ứng dụng với hai phiên riêng, đổi vai và đối chiếu kết quả. B ghi những gì mình trực tiếp quan sát. A giữ phiếu tổng hợp. T68 và P0 vẫn chờ nghiệm thu.

| Mốc | B phụ trách | A phối hợp | Điều kiện chuyển bước |
|---|---|---|---|
| 1 | Cài sạch, kiểm tra hai lần reset và phục hồi | Đưa tài liệu, ghi phần cần giải thích | Đúng SHA, đúng project mới, đủ dữ liệu |
| 2 | Kết nối điện thoại thật, mua COD | Quản lý HTX và bán hàng | Đối chiếu hai mã đơn, nhận hàng, đánh giá và QR |
| 3 | Bán hàng hai lần | Mua VietQR chung rồi kết hợp | Có ảnh và số liệu riêng cho từng lần đặt |
| 4 | Kiểm tra năm ngoại lệ rồi đổi người tạo ca | Tạo ca rồi kiểm tra chéo | Có kết quả của cả hai, phân biệt kiểm thử tự động |
| 5 | Đối chiếu tệp nhóm Admin và Kho, đọc màn hình hai nhóm còn lại | Làm phần đối ứng | Đủ 14 dòng trong phiếu, ghi rõ sai khác |
| 6 | Lưu nhật ký B, dừng đúng lab | Rà hồ sơ, ghi kết luận riêng | Cả hai xác nhận phần đã thử và phần thiếu |

**Tài liệu cần mở** · [Phiếu T68 cố định](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/36c24f7bee5536bf3cfd61108ff6ba8d5807cc71/docs/t68-phieu-tong-duyet.md) · [Cài đặt T67](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/docs/t67-demo.md) · [Kịch bản và tài khoản T68](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/docs/t68-tong-duyet.md) · [Luồng T64](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/tests/evidence/TV_A/T64/README.md) · [Ngoại lệ T66](https://github.com/tranducanhyn99-prog/ocop-marketplace/blob/d1649adb088582f1e945a68e26d63f4b834a696c/tests/evidence/TV_A/T66/README.md).

## 1. Trước buổi thử

- [ ] Hẹn giờ Việt Nam, ghi tên A/B, máy B, hệ điều hành, điện thoại, phiên bản trình duyệt và người giữ máy. Dùng dữ liệu giả có nhãn. Không chuyển tiền, mở ứng dụng ngân hàng hay dùng tài khoản thật.
- [ ] B tạo thư mục minh chứng ngoài Git, ví dụ Documents/Skydive/T68-B/NGAY-GIO. Lưu bản sao phiếu trước khi chuyển về commit thử vì phiếu được thêm sau đó. Tạo các thư mục 01-Cai-sach, 02-COD, 03-VietQR, 04-Ket-hop, 05-Ngoai-le, 06-Bao-cao, 07-Ket-thuc.
- [ ] A và B thống nhất cách ghi **Đạt / Lỗi / Chưa thử**. Nếu đang chờ thiết bị hoặc chưa nhìn thấy kết quả thì ghi Chưa thử. Mỗi dòng cần người xác nhận, giờ, vai, mã đối tượng, kết quả thực tế và đường dẫn minh chứng. Tách thao tác trực tiếp, dữ liệu dựng sẵn và kiểm thử tự động.
- [ ] Dùng tài khoản demo trong tài liệu T68. Vào /tai-khoan để đăng nhập, /khong-gian để chọn đúng vai và phạm vi, bấm Chuyển vai trò rồi kiểm tra vai hiện tại. Hai người dùng hai thiết bị hoặc hồ sơ trình duyệt tách biệt. Không dùng hai tab chia sẻ phiên để đóng hai vai.

### Phân biệt lab cũ và bản sạch

Trên máy A, project mv-t68-a-20261229-1100 đã dừng và còn hai volume. B không tự bật, reset hoặc dọn lab này. Nếu A muốn kiểm tra tiếp hai đơn cũ, A mở đúng lab và cho B kiểm tra **trước mọi reset**. B vào /don-hang, tìm đúng lần đặt 3a9fcd95 và hai mã sau.

| Đơn COD cũ | Giá trị | Trạng thái A đã thấy |
|---|---:|---|
| 78df6e68-f742-4cdf-a2be-e06236800ce6 | 230.000 đ | Đã giao đủ, đã thu COD, chờ người mua |
| db8e5dad-c5d9-421a-89da-e0ef2abdf6f7 | 320.000 đ | Đã giao đủ, đã thu COD, chờ người mua |

Nếu trạng thái đã thay đổi, chụp lại rồi ghi thực tế. Nếu còn nút nhận đủ, thực hiện phần người mua ở mục 3. Không xác nhận nhầm đơn theo giá. Hai lượt cũ 745980c3 và dc520aef đã hoàn thành bằng phiên mô phỏng. Cả ba lượt thiếu ảnh. Khi B dựng máy sạch phải lấy mã mới, không tìm các mã trên trong DB mới.

## 2. B tự dựng máy sạch

B đọc hướng dẫn và tự thao tác. A quan sát, ghi nguyên bước B cần hỗ trợ, lỗi và cách khắc phục. Nếu dùng lại máy đã có sẵn môi trường thì mô tả đúng thực tế và để tiêu chí máy sạch Chưa thử. Chuẩn bị PowerShell 7.4+, Git, Docker Desktop Linux containers, Compose 2.24+, Node 24 và npm. Bước build và npm ci có thể cần mạng. Nếu thiếu công cụ hoặc không được phép tải, dừng ở bước đó và báo A.

Trong PowerShell, bắt đầu ở thư mục cha mới. Chạy từng lệnh, dừng khi có lỗi. Dùng cùng cửa sổ trong suốt phiên. Đổi tên thư mục nếu đã tồn tại.

~~~powershell
$PSVersionTable.PSVersion
git --version
node --version
npm --version
docker version
docker compose version
docker compose ls -a
git clone --branch dev https://github.com/tranducanhyn99-prog/ocop-marketplace.git mien-viet-t68-b
Set-Location mien-viet-t68-b
$ev = Join-Path $HOME "Documents/Skydive/T68-B/$(Get-Date -Format yyyyMMdd-HHmmss)"
New-Item -ItemType Directory -Path $ev -Force
Copy-Item -LiteralPath docs/t68-phieu-tong-duyet.md,docs/HUONG-DAN-T68-B.md -Destination $ev
git switch --detach d1649adb088582f1e945a68e26d63f4b834a696c
git rev-parse HEAD
git status -sb
$env:COMPOSE_PROJECT_NAME="mv-t68-b-$(Get-Date -Format yyyyMMddHHmmss)"
$env:COMPOSE_FILE='compose.p0.yaml'
$env:MV_P0_APP_PORT='35681'
$env:MV_P0_DB_PORT='55681'
$env:COMPOSE_PROJECT_NAME
Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 35681,55681
~~~

Nếu đã có thư mục minh chứng, đặt $ev theo đường dẫn thực tế. Nếu phiếu không có trong dev, lấy bản cố định ở đầu tài liệu. Chỉ tiếp tục khi SHA khớp, tên project mới và hai cổng trống. Nếu cổng bận, chọn cổng khác, sửa biến, kiểm tra lại và dùng nhất quán cho điện thoại. Không dừng dịch vụ đang chiếm cổng.

~~~powershell
docker compose up -d --build --wait
docker compose exec -T app npm run db:migrate
docker compose ps
docker volume ls --filter "label=com.docker.compose.project=$env:COMPOSE_PROJECT_NAME"
$base="http://127.0.0.1:$env:MV_P0_APP_PORT"
~~~

Chụp SHA, trạng thái Git, phiên bản công cụ, tên project, cổng chỉ trên 127.0.0.1 và volume riêng. Nếu ứng dụng hoặc DB không thuộc project B, dừng kiểm tra. Không dùng .env cá nhân hay chụp toàn bộ cấu hình môi trường.

### Hai lần reset và phục hồi

**Reset thay dữ liệu và phiên đăng nhập.** Chỉ B thao tác trên project mới. Trước mỗi lần, cả hai ngừng ghi, lưu ảnh và đối chiếu tên container bằng docker compose ps. Chạy khối dưới hai lượt riêng biệt ở đầu buổi. Chụp kết quả lượt 1 trước khi thực hiện lượt 2.

~~~powershell
docker compose ps
docker compose exec -T app node --import tsx scripts/demo-p0-reset.ts
Invoke-RestMethod "$base/api/health/ready"
docker compose exec -T db psql -U mienviet -d mienviet_p0_demo -c 'select count(*),sum(captured) from checkout_order'
~~~

Mỗi lượt cần ready=true, 200 đơn và 10.000.000 đ. Kiểm tra thêm 10 HTX, 5 cơ sở độc lập, 90 sản phẩm, 10 địa phương và 12 vai kể cả khách. Sau đó dùng script có sẵn để kiểm tra phục hồi sang project tạm.

~~~powershell
$backup=Join-Path $HOME "mv-t68-b-backup-$(Get-Date -Format yyyyMMdd-HHmmss)"
./scripts/verify-demo-backup.ps1 -Project $env:COMPOSE_PROJECT_NAME -BackupDirectory $backup
docker compose ps
Invoke-RestMethod "$base/api/health/ready"
~~~

Chụp kết quả khớp số đơn, danh sách mã đơn, tổng thu và tệp riêng. Không gửi bản dump. Sau reset mở phiên trình duyệt mới, đăng nhập lại và lấy mã mới.

## 3. Điện thoại thật và lượt COD

1. Cả hai dùng **cùng ứng dụng trên máy B**. Máy tính mở địa chỉ $base. Với Android nối USB vào chính máy đó, dùng Chrome DevTools Port forwarding như mục 2 của phiếu. Nếu đã có ADB và chỉ có đúng thiết bị thử được cấp quyền, dùng hai lệnh dưới. Thay 35681 nếu đã đổi cổng ứng dụng.

   ~~~powershell
   adb devices
   adb reverse tcp:35681 tcp:35681
   ~~~

2. Mở http://127.0.0.1:35681 trên Chrome điện thoại. Đối chiếu cùng mã đơn mới trên hai màn hình. Không chuyển tiếp PostgreSQL. Với iPhone chỉ dùng đường kết nối thử đã được duyệt. Nếu không kết nối được, ghi Chưa thử điện thoại và QR thật. Vẫn có thể kiểm tra hai phiên desktop.
3. A dùng demo-chuthe-1 ở CooperativeManager giới thiệu HTX Nông sản Vườn Sông Hồng, demo-thanhvien-1 ở Producer, nguồn gốc, lô và OCOP. B kiểm tra hồ sơ có sẵn. Nếu diễn tập từ đầu, dùng hồ sơ giả mới, A gửi, B dùng demo-moderator duyệt, A liên kết và nhập lô. Lưu riêng bằng chứng gửi, duyệt và thay đổi tồn. Không ghi nhận seed là tự đăng ký.
4. B dùng demo-buyer trên điện thoại. Tìm đúng HTX và ba SKU KICH-BAN-DAU, KICH-BAN-CA-PHE, KICH-BAN-MAT-ONG. Thêm mỗi loại một hộp, mở /dat-hang, chọn địa chỉ mẫu và tuyến vận chuyển 6 giờ. Bấm **Xem đơn dự kiến**. Dâu tách riêng 230.000 đ, cà phê và mật ong 320.000 đ. Chọn COD từng đơn. Chụp trước khi xác nhận.
5. B đặt một lần, ghi mã lần đặt và hai UUID từ /don-hang. Đọc cho A kiểm tra. A chọn Seller đúng shop, vào /don-ban, làm lần lượt từng đơn. Chụp xác nhận, tạo mã vận đơn, bàn giao, lô thực xuất và giao đủ mẫu. Nhập Tiền thực thu đúng từng khoản rồi Đối chiếu COD. Không nhập 550.000 đ cho một đơn.
6. B tải lại /don-hang. Kiểm tra mã vận đơn, Đã thu COD và số tiền của từng đơn. Chụp trước và sau khi bấm **Đã nhận đủ hàng** từng đơn. Đánh giá đúng cà phê bằng nhận xét có nhãn mô phỏng. Lưu trạng thái đã đánh giá. B mở camera quét QR truy xuất lô từ màn hình của A, đối chiếu mã lô thực xuất, SKU, HTX, nguồn gốc. Không quét mã thanh toán. Kiểm tra trang công khai không lộ đơn, địa chỉ, hồ sơ riêng.
7. B dùng demo-finance lọc ngày vừa chạy, đối chiếu đúng hai mã và trạng thái sau nhận hàng. Không cộng đơn lịch sử. Hai bên mở lại ảnh và xác nhận đủ trước khi đổi vai.

## 4. Đổi vai thật · B bán, A mua

B giữ máy tính và đăng nhập demo-chuthe-1 ở Seller. A dùng phiên người mua trên điện thoại. Đăng xuất hoặc đổi hồ sơ trình duyệt khi đổi vai. Kiểm tra giỏ đã trống và chọn lại ba SKU ở mục 3. Lặp đầy đủ hai lần với mã mới.

| Lượt | A thao tác | B kiểm tra và xử lý |
|---|---|---|
| VietQR chung | Chọn Trả chung → VietQR mô phỏng. Chụp tổng 550.000 đ. Đặt một lần, dùng Gửi kết quả thanh toán mẫu 550.000 đ. | Chụp từng đơn đã thu 230.000 và 320.000 đ. Xác nhận, tạo vận đơn, bàn giao, kiểm tra lô và giao đủ từng đơn. Không thu thêm COD. |
| Kết hợp | Chọn riêng từng đơn, COD dâu 230.000 đ và VietQR mô phỏng 320.000 đ. Chỉ gửi kết quả mẫu cho 320.000 đ. | Kiểm tra đúng phương thức, giao cả hai đơn như trên. Chỉ đối chiếu COD 230.000 đ ở đơn dâu. |

Sau **mỗi lượt**, A nhận đủ, đánh giá cà phê, quét QR và báo mã lô cho B kiểm tra. B mở demo-finance, lọc ngày chạy theo giờ Việt Nam. Đối chiếu cả hai mã và sản lượng theo thành viên. Khi giao đủ, không hoàn tiền, số mong đợi là phí 6.900 + 9.600 = 16.500 đ, phần người bán 223.100 + 310.400 = 533.500 đ. Ghi trạng thái thực tế. Không chi tiền thật. Không dùng số tháng 1 để kết luận cho đơn vừa đặt.

**Ảnh cần lưu mỗi lượt** · giỏ và tuyến, hai phương thức trước đặt, mã lần đặt và hai đơn, kết quả mẫu hoặc COD riêng, xác nhận và vận đơn, bàn giao kèm lô thực xuất, giao đủ, nhận đủ, đánh giá, QR thật, tài chính theo mã đơn. Một ảnh có thể minh chứng nhiều mốc nếu đọc được. Thiếu ảnh nào ghi rõ trước khi chuyển lượt. Ảnh chụp lại sau thao tác chỉ chứng minh trạng thái lúc chụp.

## 5. Năm ngoại lệ và kiểm tra chéo

A tạo tình huống, B kiểm tra ở phiên khác, sau đó đổi vai. Ghi riêng người tạo và người xác nhận. Trước mỗi ca độc lập, lưu chứng cứ cũ rồi khôi phục dữ liệu demo theo T67 trên đúng lab B. Không reset giữa lúc hai người đang thao tác cùng ca. Với mốc thời gian hoặc tranh chấp khó tái hiện, mở hướng dẫn T66 ở đầu tài liệu, dùng DB test tách biệt trong cửa sổ khác. Không chỉnh đồng hồ máy, không trỏ bộ test vào DB demo. Ghi rõ ca nào chỉ có kết quả tự động.

| Ca | Cách phối hợp | Dấu hiệu và minh chứng |
|---|---|---|
| 01 · Tranh tồn | A và B dùng demo-buyer và demo-buyer-2, cùng chọn 4 trong 5 hộp Dâu tây vườn ven sông (`KICH-BAN-TRANH-TON`). Đếm ngược rồi cùng đặt. | Một đơn 920.000 đ. Phiên kia chỉ còn 1 hộp, tự chọn lại 230.000 đ. Chụp hai phiên và tồn sau đặt. |
| 02 · Ngoài vùng | Người mua đổi tuyến sang 36 giờ. Người kia kiểm tra giỏ và đơn dự kiến, sau đó thử chỉ còn dâu. | Dâu ở lại giỏ, phần mua được 320.000 đ. Nếu chỉ có dâu phải bị chặn. Lưu ảnh tuyến, tổng và thông báo. |
| 03 · OCOP | Một bên kiểm tra hồ sơ hết hạn, bên kia thử đặt mới và bàn giao. Dùng demo-support và demo-moderator đối chiếu các mốc được kiểm soát. | Chặn đặt mới và bàn giao, nhắc 12h, CSKH 24h, hủy 48h. Phản hồi dừng nhắc, đơn đang giao tiếp tục, lịch sử còn. Ghi từng mốc thực sự quan sát. |
| 04 · Hủy | Tạo hai đơn trả chung. Seller xác nhận và tạo vận đơn rồi tạm dừng. Người mua hủy riêng dâu. Người bán bàn giao đơn kia. | Hoàn đúng 230.000 đ một lần. Đơn kia tiếp tục. Không tự hủy được sau bàn giao. Lưu lịch sử hoàn, tiền và tồn. |
| 05 · Thu hồi | Một bên cách ly LO-THU-HOI-A. Bên kia kiểm tra kho, danh sách đơn, hậu mãi và quét QR cả hai lô. | Chỉ A bị ảnh hưởng, LO-THU-HOI-B không bị cách ly theo. Lưu mã lô, mã đơn và ảnh đối chứng. |

### Mục kiểm tra bổ sung trên phiếu

- [ ] **Phân quyền.** Dùng hồ sơ giả, mở lần lượt bằng vai được phép và vai ngoài phạm vi. Kiểm tra shop, giấy tờ, tệp riêng và báo cáo. Lưu trạng thái bị từ chối, tránh chụp nội dung riêng. Thử liên kết HTX thứ hai, khác tỉnh và cảnh báo bán trùng. Không dùng cùng một tài khoản cho cả hai phía.
- [ ] **Thời hạn và lặp.** Đối chiếu trước, đúng và sau hạn bàn giao. Kiểm tra thao tác lặp không ghi tăng tồn, hoàn hoặc thu hai lần. Với hàng 500.000 đ, phí giao 30.000 đ, hoàn hàng 100.000 đ, hoa hồng kỳ vọng 12.000 đ. Ghi mã giao dịch trước và sau.
- [ ] **T34/T36.** Một người tạo bài, người có quyền duyệt, công bố rồi ẩn. Người kia dùng phiên khách kiểm tra từng trạng thái. So bán chạy với đơn hoàn tất. Thử Danh mục, OCOP, Bộ sưu tập, Hợp tác xã. Nếu thử trạng thái rỗng, dùng DB test rỗng riêng. Không xóa dữ liệu demo.
- [ ] **12 vai.** Ghi nhận khách, Customer, Producer, CooperativeManager, Seller, OrderStaff, WarehouseStaff, FinanceStaff, SupportStaff, Moderator, Admin, SuperAdmin. Dùng bảng tài khoản ở tài liệu T68, ghi vai hiện hành và một thao tác đúng quyền.

## 6. Đối chiếu 14 báo cáo

Chỉ chuyển bước khi đã lưu ảnh, mã đơn và kết quả cả ba lượt và năm ngoại lệ. Hai người dừng ghi. B kiểm tra lại tên project, cổng và thư mục checkout. Làm đúng **mục 4 của phiếu T68** trong cửa sổ PowerShell của lab B. Chuẩn bị phụ thuộc theo phiếu, đặt APP_ENV=demo, POSTGRES_DB=mienviet_p0_demo và cổng DB của lab B, dùng chuỗi kết nối demo trong phiếu. Không đưa chuỗi kết nối vào biên bản.

1. Reset dữ liệu báo cáo một lần trên đúng project B rồi chạy **node --import tsx scripts/demo-reports.ts đúng một lần**. Ghi giờ Việt Nam. Không chạy lại giữa các nhóm. Nếu lỗi, ghi bước dừng và xác định trạng thái trước khi thử lại.
2. Cả hai vào /bao-cao, cùng vai, cùng phạm vi, loại và kỳ. Tháng 1 là 01–31/01/2026. “Hôm nay” là ngày chạy dữ liệu báo cáo ở Việt Nam, không mặc định ngày trong nhật ký A.
3. Người đọc màn hình chụp tiêu đề, bộ lọc, cột và dòng dữ liệu. Với bảng dài, chụp thêm phần giữa và cuối. Người đối chiếu tải Excel và PDF, kiểm tra hộp Save của Brave, tên tệp, kỳ bên trong và mở bằng trình xem. Nếu cột Excel hẹp, giãn để xem, không lưu thay đổi. Giữ cả tệp gốc.
4. Đọc chéo số dòng, mã, thời gian, số lượng, số tiền, trạng thái và tổng. Ghi dòng khác biệt và ảnh hai phía. Nếu chỉ tải tệp hoặc thấy bảng tiêu đề, ghi Chưa thử phần nội dung. Bảng dưới ghi **số dòng A từng thấy** để dò nhanh. Mỗi người phải ghi kết quả mới của mình.

| Nhóm và tài khoản | Báo cáo | Kỳ | A từng thấy | Đọc web | Đối chiếu Excel/PDF | Kết quả và bằng chứng |
|---|---|---|---:|---|---|---|
| 1 · demo-admin | Tổng quan | 01/2026 | 36 | A | B | |
| 1 · demo-admin | Đơn hàng | 01/2026 | 7 | A | B | |
| 1 · demo-admin | OCOP | 01/2026 | 16 | A | B | |
| 1 · demo-admin | Địa phương | 01/2026 | 10 | A | B | |
| 1 · demo-admin | Truy xuất và thu hồi | Hôm nay | 92 | A | B | |
| 1 · demo-admin | Vận chuyển | 01/2026 | 1 | A | B | |
| 1 · demo-admin | Vi phạm | Hôm nay | 1 | A | B | |
| 1 · demo-admin | Nhật ký | Hôm nay | 1 | A | B | |
| 2 · demo-finance | Doanh thu | 01/2026 | 16 | B | A | |
| 2 · demo-finance | Đối soát | 01/2026 | 17 | B | A | |
| 2 · demo-finance | Hiệu quả HTX | 01/2026 | 1 | B | A | |
| 2 · demo-finance | Thành viên | 01/2026 | 6 | B | A | |
| 3 · demo-warehouse | Tồn kho | 01/2026 | 7 | A | B | |
| 4 · demo-support | Hậu mãi | Hôm nay | 2 | B | A | |

**Các điểm B cần đọc chéo kỹ**

- Đơn hàng từng có 200 đơn, 198 hoàn thành, 99% giao thành công. Tổng thu seed 10 triệu và GMV 9,9 triệu có phạm vi khác nhau. Kiểm tra định nghĩa trước khi ghi lỗi.
- A từng thấy Tổng quan có 0 sản phẩm 3 sao, Địa phương có 0 sản phẩm nhưng OCOP có 15 chứng nhận còn hiệu lực cuối kỳ. So thời điểm nộp sản phẩm với thời hạn chứng nhận. Ghi lại nếu tái hiện, không tự kết luận nguyên nhân.
- Theo mã đơn, đối chiếu hai dòng thu hồi với hậu mãi và trạng thái tạm giữ. Kiểm tra LO-THU-HOI-A có tồn vật lý nhưng khả dụng 0. Lô B được đối chứng theo trạng thái cách ly.
- Doanh thu có 16 dòng 50.000 đ, hoa hồng 1.500 đ mỗi dòng. Đối soát từng ghi 776.000 đ ngày 26/01. Một thành viên giao 16 sản phẩm, ròng 800.000 đ trên 6 dòng. So cả thời điểm chốt kỳ và thời điểm thu hồi.
- A đã tự xem 5 cặp tệp nhóm 2 và 4. Việc đó không thay cho lượt B đọc màn hình trực tiếp. B đối chiếu 9 cặp tệp nhóm 1 và 3. Lưu chung đủ 14 ảnh bảng hoặc nhiều hơn, 14 Excel, 14 PDF theo đúng phiên.

## 7. Nhật ký, minh chứng và kết thúc

Đặt tên gợi ý `L1-B-COD-<8-ky-tu-ma-don>-nhan-du.png`, `E04-A-hoan-tien.png`, `BC03-B-OCOP-202601.pdf`. Mỗi người điền một dòng cho từng bước trong bản sao phiếu. Khi tìm thấy lỗi, giữ ảnh và dữ liệu trước khi sửa hoặc chạy lại. Không đưa mật khẩu, cookie, mã phiên, dump DB, giấy tờ hay dữ liệu cá nhân vào thư mục chia sẻ.

| Giờ VN | Người, vai, thiết bị | Mã lượt / đơn / lô | Thao tác và kỳ | Mong đợi | Quan sát thực tế | Đạt / Lỗi / Chưa thử | Tệp |
|---|---|---|---|---|---|---|---|
| | | | | | | | |

| Mã lỗi | Cách lặp lại | Ảnh hai phía | Người xử lý | Kết quả thử lại |
|---|---|---|---|---|
| | | | | |

Trước khi dừng, mỗi người mở thử các tệp của mình. Đối chiếu lại ảnh cả ba lượt, mã sáu đơn, hai lần reset, phục hồi, điện thoại thật, năm ngoại lệ và 14 báo cáo. Ghi đầu mục thiếu và lịch thử lại.

Nếu đã dùng ADB, chạy `adb reverse --remove tcp:35681` với đúng cổng đã dùng. Nếu dùng DevTools thì bỏ dòng chuyển tiếp do mình tạo. Tắt gỡ lỗi USB đã bật cho buổi thử. Trong cửa sổ ban đầu, kiểm tra tên project và danh sách container.

~~~powershell
$env:COMPOSE_PROJECT_NAME
docker compose ps
~~~

Chỉ khi đúng project thử của B mới chạy các lệnh sau.

~~~powershell
docker compose stop app db
docker compose ps -a
docker volume ls --filter "label=com.docker.compose.project=$env:COMPOSE_PROJECT_NAME"
~~~

Lưu trạng thái exited và hai volume. Không dùng down -v, prune hay dừng Docker Desktop. B ghi nhật ký của mình, A ghi riêng phần A. Mỗi người tự điền kết luận trong phiếu, không ký thay. Chỉ lưu nội bộ để cả hai rà lại. Chưa gửi biên bản hoặc đánh dấu P0 hoàn tất.

Nhật ký và tệp xuất của A được lưu riêng. B dùng [phiếu tổng duyệt](t68-phieu-tong-duyet.md) để ghi kết quả của mình.
