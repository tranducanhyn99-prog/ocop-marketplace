# Phiếu nghiệm thu cho A · Phase 7–9 của B

**Trạng thái:** B tự kiểm kỹ thuật; không thay A phê duyệt hay đánh dấu Hoàn tất. Nhánh phụ thuộc mã nền Phase 4–6 (#90) và Phase 3 (#89). Khi nền chưa merge, so diff riêng từ `22137cd` và xác nhận kế hoạch hợp nhất trước khi review migration.

## Mở bản mô phỏng

Dùng Node 24, PostgreSQL demo cục bộ, không dùng dữ liệu thật. Từ gốc repo:

```sh
npm ci
cp -n .env.demo.example .env.phase1-demo.local
docker compose -p mienviet-phase1-demo --env-file .env.phase1-demo.local up -d --wait
MIENVIET_ENV_FILE=.env.phase1-demo.local npm run db:migrate
MIENVIET_ENV_FILE=.env.phase1-demo.local npm run demo:phase789
node --env-file=.env.phase1-demo.local node_modules/next/dist/bin/next dev --port 3001
```

Mở `http://localhost:3001`. Lệnh in tài khoản/mật khẩu **mới, chỉ dùng cho demo**, liên kết hai sản phẩm và mã đơn tài chính mẫu. Không gửi mật khẩu vào PR/log. Lệnh chỉ thêm một bộ mới, không xóa dữ liệu; từ chối DB test/dev và mọi host không phải `127.0.0.1:55434/mienviet_demo`. Mở cửa sổ riêng cho mỗi vai trò hoặc chuyển vai trò từ `/khong-gian`. Địa chỉ cũ chưa có tỉnh/thành cần bổ sung tại `/dia-chi` trước khi dùng giao hàng.

## A chạy lại luồng chính và ít nhất một ngoại lệ mỗi phase

| Phase | Luồng chính cần tái hiện | Ngoại lệ / kết quả mong đợi |
| --- | --- | --- |
| **7** · #39/#41/#43/#45 | Buyer mở hai link sản phẩm 230.000đ/320.000đ, thêm vào giỏ, dùng địa chỉ mặc định Huế, xác nhận hai đơn và trả bằng QR mô phỏng chung. | Gửi 550.001đ: từ chối, rồi 550.000đ: thu đúng từng đơn. Tranh chấp 5 hộp/2 yêu cầu mua 4 phải còn 1 ở phản hồi 409. Thử tỉnh gửi lên khác tỉnh đã lưu hoặc giao dịch tới sau khi tồn đã giải phóng: không tạo sai đơn, không hồi phục tồn. |
| **8** · #47/#49/#51/#53/#55 | Tại `/don-hang`, hủy riêng đơn 230.000đ trước bàn giao; tài chính thấy khoản hoàn 230.000đ tại `/tra-soat`; đơn 320.000đ tiếp tục. Seller dùng `/don-ban` xác nhận, tạo vận đơn, bàn giao, giao đủ; buyer gửi hồ sơ có ảnh riêng. | Tạo mã vận đơn chưa làm mất quyền hủy; sau bàn giao phải chặn hủy. Với OCOP hoặc thu hồi, thử lô thay thế hợp lệ và không còn lô; thử hồ sơ ảnh từ tài khoản không có quyền. Với đơn đã giao 2 lô, chỉ hoàn phần lô ảnh hưởng. |
| **9** · #57/#59/#61/#63 | Tài chính mở `/tai-chinh`: đơn mẫu 500.000đ + 30.000đ, đã hoàn 100.000đ tiền hàng → hoa hồng 12.000đ, phần người bán 388.000đ. Xuất XLSX/PDF tại `/bao-cao`; đối chiếu lượng giao 6/4, hoàn 2 thuộc lô B. | Vai trò kho không tải doanh thu; quản lý HTX không thấy tiền. Chạy test đối soát để kiểm khoản −97.000đ sau chi và không lập lệnh chi âm khi chạy lặp. Đơn còn tranh chấp không đủ điều kiện chi. |

Chạy tự động: `npm run db:migrate`, `npm run db:seed`, `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e -- --workers=2`. Dùng DB test riêng theo README dự án, **không trỏ Vitest/Playwright vào DB demo**. [Log trên PostgreSQL mới, ảnh/video và tệp mẫu](../tests/evidence/TV_B/Phase-7-8-9/README.md).

## Ghép với nhánh giao nhận của A

Không sửa nhánh A tại `22f9fac`. Khi ghép, đối chiếu journal Drizzle trước khi chạy migration: giữ `0019_cod_collection_time` của B và xử lý thứ tự hoặc mã migration nếu trùng. Giữ cả mốc `codCapturedAt` (thời điểm xác nhận thực thu, không phải thời điểm giao) và ETA có thời gian chuẩn bị của A. Chạy thử cả migration DB trống lẫn DB đã có dữ liệu; thử thu COD sau mốc chốt và đổi tuyến có thời gian chuẩn bị trước khi nghiệm thu.

## Cổng còn mở — không tính là đã nghiệm thu

- VNPAY mặc định **mô phỏng** theo Q1. Adapter VNPAY Sandbox đã có kiểm thử hợp đồng cục bộ (chuyển hướng, IPN xác thực, sai tiền, callback lặp, hết hạn). Để thử end-to-end với VNPAY, bật `MV_VNPAY_SANDBOX=1`, cấp `MV_VNPAY_TMN_CODE`, `MV_VNPAY_HASH_SECRET`, `MV_VNPAY_RETURN_ORIGIN` (HTTPS công khai), đăng ký IPN `/api/checkout/vnpay/ipn` bằng cấu hình nhà cung cấp. Reverse proxy phải ghi đè `X-Forwarded-For` bằng IP người mua. Không đưa secret vào Git/chat và không dùng thông tin production. Chưa có kết quả qua VNPAY bên ngoài.
- T45/T47/T49/T51 của A: bridge chỉ đủ xác nhận, giao đủ mẫu và ghi lô thực xuất. A vẫn cần rà giao thiếu/giao lại/hoàn kiện, nhắc xác nhận đơn/nhận hàng và tự hoàn thành. Quét OCOP và kỳ đối soát dùng lệnh riêng (`npm run orders:ocop`, `npm run orders:complete`, `npm run finance:settle`), lịch chạy ngoài web cần được cấu hình khi trình diễn tự động.
- T50/T52/T54: đối chiếu lịch sử liên hệ OCOP/thu hồi, quyền tải bằng chứng, và biện pháp cho COD chưa thu không thể thay lô. Bằng chứng lưu ngoài `public`; không tải hồ sơ thật. Phí giao/tiền hàng hoàn được tách; phần hoàn và điều chỉnh được mô phỏng.
- T59/T61 của A: dùng chung số liệu và đủ 8 báo cáo vận hành để nghiệm thu đủ 14 báo cáo P0. Không đổi trạng thái Issue sang Hoàn tất trước review, merge và xác minh Issue đã đóng.
