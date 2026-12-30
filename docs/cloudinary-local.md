# Ảnh công khai trên localhost

Mặc định `IMAGE_STORAGE=local`. Không cần tài khoản Cloudinary để chạy P0. Mỗi máy cần giữ DB và thư mục .mv-private tương ứng. Với Compose P0, thư mục này nằm trong volume p0-private. Khi sao lưu, giữ cả volume và PostgreSQL. Không dùng down -v để đổi chế độ.

## Lấy khóa cho máy A hoặc B

Dùng chung `.env.local` với Next.js và PostgreSQL. Nếu từng dùng `.env.cloudinary.local`, chuyển năm dòng cấu hình ảnh sang `.env.local`. Các lệnh không đọc tệp cũ nữa.

1. Đăng nhập [Cloudinary Console](https://console.cloudinary.com/). Chọn đúng Product Environment của đồ án. Trong Settings → API Keys, lấy Cloud name và cặp API Key, API Secret của cùng môi trường. Nếu không thấy secret cũ, tạo cặp riêng cho máy này khi có quyền, không thay khóa của người khác.
2. Tại gốc checkout, chạy lệnh sau bằng PowerShell. Tệp đích được Git bỏ qua.

~~~powershell
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
~~~

3. Điền CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET. Đặt CLOUDINARY_FOLDER riêng như mienviet/a hoặc mienviet/b. Không chép nguyên CLOUDINARY_URL vào ô secret. Không dùng NEXT_PUBLIC_, không chia sẻ khóa qua Git, chat, log hay ảnh. Tránh in docker compose config khi có khóa.
4. Sau npm ci với Node 24, chạy `npm run images:check`. Lệnh gọi ping của Admin API, không tải ảnh. Nếu khóa bị giới hạn quyền, kiểm tra quyền ping trước khi kết luận khóa sai. Chỉ bật IMAGE_STORAGE=cloudinary khi muốn gửi ảnh công khai tới dịch vụ ngoài máy.
5. Với Next.js đã cấu hình DB riêng trong .env.local theo README, chạy `npm run dev` rồi mở http://127.0.0.1:3000. Khi cần thử lại ảnh cũ, chạy `npm run images:sync` từ cùng checkout, đúng DB và thư mục ảnh.
6. Với Compose P0, giữ nguyên project, cổng, volume và biến của phiên T67. Thêm `--env-file .env.local` vào lệnh docker compose hiện có, trước `up`. Build lại app khi cập nhật mã. Dùng cùng tùy chọn với `exec app npm run images:sync` để đọc đúng DB và volume trong container. Biến môi trường shell có thể ưu tiên hơn tệp. Không thực hiện reset.

## Thử từ giao diện

- Người bán mở /san-pham-nhap, tải ảnh sản phẩm và biến thể. Chấp nhận JPEG, PNG, WebP tĩnh, tối đa 1 MiB mỗi ảnh và 20 triệu điểm ảnh. Ảnh được mã hóa lại thành WebP, giới hạn cạnh 1600 px, bỏ metadata. Ảnh tải lên thay ảnh mẫu.
- Với gian hàng hoặc HTX dùng ô ảnh bìa riêng tại /ban-hang. Ảnh cơ sở, chứng từ, chứng nhận và minh chứng khiếu nại không nằm trong danh sách đồng bộ. Chỉ chọn ảnh phù hợp để công khai.
- Kiểm tra quyền xem bản nháp, duyệt ở /duyet-san-pham hoặc /kiem-duyet. Sau duyệt thông thường, máy chủ thử đồng bộ. Kiểm tra trang sản phẩm hoặc gian hàng bằng DevTools Network. Khi thành công ảnh có URL res.cloudinary.com. DB giữ mã ảnh, bản WebP và dấu đồng bộ nằm trong .mv-private/product-images. Không tự quét toàn bộ volume.
- Chặn riêng res.cloudinary.com trong DevTools rồi tải lại, giữ localhost hoạt động. Ảnh trở lại bản cục bộ khi tải lỗi hoặc sau 4 giây. Khi chủ động dùng offline, đặt IMAGE_STORAGE=local rồi khởi động lại ứng dụng hoặc tạo lại container app với cùng volume. Không cần khóa để đọc bản local.
- Sau khi có mạng, bật lại cloudinary và chạy images:sync để thử lại ảnh thiếu, kể cả ảnh duyệt qua kháng nghị và ba ảnh mẫu. Lệnh chỉ gửi ảnh sản phẩm công khai, ảnh bìa đang được duyệt sử dụng và ba ảnh mẫu. Không chạy với dữ liệu thật. Khi đổi máy cần chuyển cả bản sao cục bộ, không chỉ khóa.

Ảnh đã đồng bộ có URL công khai. Ẩn sản phẩm hoặc đổi chế độ không thu hồi URL đã gửi. Nếu cần thu hồi, gỡ ảnh trên Cloudinary và xử lý cache của CDN. Chưa có tác vụ tự động xóa ảnh cũ. Không dùng kho công khai cho tài liệu cần kiểm soát quyền.

[Hướng dẫn Node.js của Cloudinary](https://cloudinary.com/documentation/node_integration) · [Upload qua máy chủ](https://cloudinary.com/documentation/node_image_and_video_upload)
