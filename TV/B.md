# Nhật ký tiến độ · Thành viên B

[Quy tắc ghi tiến độ](../SPEC.md#ghi-tiến-độ) · [Phân công 10 phase](../SPEC.md#phân-công-10-phase) · [Nhật ký A](A.md) · [GitHub Issues](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1)

**Phụ trách 34 ticket** · Người review chéo **A** · Tài khoản GitHub chưa gán.

## Bảng công việc

Cập nhật **Trạng thái** và **Bằng chứng** trên dòng tương ứng. Dùng liên kết tới nhánh, pull request, nguyên mẫu hoặc kết quả kiểm thử. Đối chiếu mục **Blocked by** trên GitHub khi nhận việc. Mỗi lần thay đổi, thêm một dòng vào [nhật ký theo ngày](#nhật-ký-theo-ngày).

| Phase | Ticket | Công việc | Trạng thái | Bằng chứng |
| :---: | --- | --- | --- | --- |
| 01 | [T03 · #4](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) | Khởi tạo ứng dụng và môi trường Docker | Hoàn tất | [PR #72](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/72) đã merge, Issue #4 đã đóng |
| 01 | [T05 · #6](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/6) | Thiết lập kiểm thử tự động và CI | Chờ review | #86 đã merge; cặp CI đỏ/xanh của lỗi E2E đã ghi tại #6, Issue vẫn mở |
| 01 | [T06 · #7](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/7) | Hoàn thiện môi trường demo ban đầu | Chờ phụ thuộc | #87 đã merge; A đã chạy lại reset demo và ba ca từ chối; Issue vẫn mở |
| 02 | [T08 · #9](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/9) | Kiểm tra quyền theo vai trò và phạm vi | Chờ review | `467c0a2`: API và điều hướng không gian; E2E hai gian hàng |
| 02 | [T10 · #11](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/11) | Chuyển vai trò và ghi nhật ký cấp quyền | Chờ review | `84e2761`, `c50cd0f`: vai trò được cấp, mất quyền sau thu hồi và nhật ký |
| 02 | [T12 · #13](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/13) | Quản lý địa chỉ và xác minh số điện thoại | Chờ review | E2E CRUD, mặc định, truy cập chéo, OTP sai/hết hạn/đã dùng |
| 03 | [T14 · #15](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/15) | Lập hồ sơ người sản xuất | Chờ review | E2E: tự bật Producer, nhập hộ có đồng ý, xác nhận bản nháp |
| 03 | [T16 · #17](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/17) | Xác nhận liên kết thành viên HTX hai chiều | Chờ review | PR #89: duyệt lại hồ sơ HTX không làm sai tỉnh/thành hoặc loại chủ thể của liên kết đang hiệu lực |
| 03 | [T18 · #19](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/19) | Công khai gian hàng và câu chuyện HTX | Chờ review | #90: E2E gian hàng/HTX, SKU công bố, OCOP còn hiệu lực và trạng thái trống; nhãn mới 30 ngày |
| 04 | [T20 · #21](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/21) | Soạn sản phẩm, biến thể và mùa vụ | Chờ review | E2E nháp, nhiều SKU và chặn SKU trùng; ảnh mẫu |
| 04 | [T21 · #22](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/22) | Liên kết từng sản phẩm bán qua HTX | Chờ review | E2E xác nhận hai phía và thỏa thuận rút |
| 04 | [T23 · #24](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/24) | Ngăn bán trùng giữa thành viên và HTX | Chờ review | E2E phân xử và hiển thị một niêm yết; checkout kiểm lại ở T40 |
| 05 | [T25 · #26](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/26) | Nhập và điều chỉnh tồn theo lô | Chờ review | E2E nhập 8, điều chỉnh 6 và cách ly |
| 05 | [T28 · #29](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/29) | Tính tồn khả dụng, cảnh báo và đề xuất lô FEFO | Chờ review | E2E theo ETA, FEFO nhiều lô và ngưỡng 10; còn giá/hạn công khai cho người mua, review A và phụ thuộc T25/T26 |
| 05 | [T30 · #31](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/31) | Cách ly lô và hiển thị cảnh báo thu hồi | Chờ review | E2E QR công khai sau cách ly; đối chiếu đơn thực xuất ở T50 |
| 06 | [T32 · #33](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/33) | Tìm kiếm tiếng Việt theo ba nhóm kết quả | Đang làm | #90: gợi ý sản phẩm/danh mục công khai khi rỗng; còn gợi ý khi nhập |
| 06 | [T34 · #35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/35) | Tuyển chọn bộ sưu tập và chia sẻ sản vật | Đang làm | Bộ sưu tập và chia sẻ P0; còn quản trị nội dung và chia sẻ trực tiếp qua Zalo |
| 06 | [T36 · #37](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/37) | Hoàn thiện trang chủ và điều hướng mua sắm | Đang làm | Khối dữ liệu đã duyệt; còn khối bài viết (T34), bán chạy từ đơn và giỏ dữ liệu demo |
| 07 | [T38 · #39](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/39) | Giữ và phân bổ tồn an toàn khi có tranh chấp | Chờ review | E2E API trên PostgreSQL: 5 hộp, 4 + 4 → 200/409, còn 1; T28 cần A review |
| 07 | [T40 · #41](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41) | Xác nhận đặt hàng và lưu từng đơn độc lập | Chờ review | Tách theo gian hàng/điều kiện; xác nhận không trùng, điều kiện đổi trả về dự kiến; A đối chiếu T39 |
| 07 | [T42 · #43](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/43) | Thanh toán trực tuyến và đối chiếu giao dịch mẫu | Chờ review | QR và VNPAY mô phỏng, E2E 550.000đ; chưa chạy VNPAY Sandbox nhà cung cấp |
| 07 | [T44 · #45](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/45) | Xử lý hết hạn thanh toán và kết quả đến muộn | Hoàn tất | [Nghiệm thu #45](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/45) · [PR #103](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/103) |
| 08 | [T46 · #47](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/47) | Đổi địa chỉ và tự hủy đến lúc bàn giao | Chờ review | Đổi cùng tổng; chặn đổi phí trực tuyến; hủy và bàn giao loại trừ nhau |
| 08 | [T48 · #49](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/49) | Xử lý đơn khi chứng nhận OCOP hết hiệu lực | Đang làm | [Nghiệm thu #49](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/49) · Thiếu lịch sử liên hệ và phản hồi OCOP |
| 08 | [T50 · #51](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/51) | Truy ngược đơn và thông báo thu hồi theo lô | Hoàn tất | [Nghiệm thu #51](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/51) · [PR #103](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/103) |
| 08 | [T52 · #53](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53) | Đổi trả một phần và xử lý tranh chấp | Đang làm | [Nghiệm thu #53](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53) · Thiếu lịch sử từng quyết định chuyển cấp |
| 08 | [T54 · #55](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/55) | Hoàn tiền mô phỏng theo đơn và dòng hàng | Chờ review | Giới hạn khoản thực thu, chia tiền hàng/phí và chống lặp; đối chiếu điều chỉnh sau chi tại T58 |
| 09 | [T56 · #57](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57) | Tính tiền hàng thực bán và hoa hồng | Hoàn tất | [Nghiệm thu #57](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57) · [PR #103](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/103) |
| 09 | [T58 · #59](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/59) | Đối soát và mô phỏng chi trả hằng tuần | Chờ review | Kỳ thứ Hai, tránh chi trùng, tạm giữ tranh chấp, điều chỉnh −97.000đ và chuyển số dư |
| 09 | [T60 · #61](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/61) | Đối chiếu đóng góp theo thành viên HTX | Chờ review | Ghi người sản xuất theo lô; ca 6/4 và hoàn 2, theo lô hoặc phân bổ kế toán |
| 09 | [T62 · #63](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/63) | Xuất sáu báo cáo tài chính, HTX, kho và hậu mãi | Chờ review | XLSX/PDF theo vai trò; 8 báo cáo A nghiệm thu riêng |
| 10 | [T63 · #64](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/64) | Tạo và khôi phục bộ dữ liệu trình diễn đầy đủ | Chờ phụ thuộc | — |
| 10 | [T65 · #66](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/66) | Kiểm thử tích hợp quyền, thời hạn và giao dịch lặp | Chờ phụ thuộc | — |
| 10 | [T67 · #68](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/68) | Đóng gói và kiểm tra bản demo cục bộ | Chờ phụ thuộc | — |

## Nhật ký theo ngày

Ghi cả việc thực hiện và việc review cho A. Dùng ngày theo giờ Việt Nam. Khi gặp lỗi, ghi điều kiện tái hiện và người có thể hỗ trợ. Giữ lại các dòng cũ để đối chiếu lúc bàn giao.

| Ngày | Ticket và hoạt động | Kết quả hoặc bằng chứng | Vướng mắc | Việc tiếp theo |
| --- | --- | --- | --- | --- |
| 2026-12-14 | Khởi tạo kế hoạch | 0/34 hoàn tất. T03 sẵn sàng, 33 ticket chờ phụ thuộc. | Chưa ghi nhận | Nhận [T03 · #4](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) · Khởi tạo ứng dụng và môi trường Docker. |

| 2026-12-17 | T03 · Triển khai cục bộ; chuẩn bị T05/T06 | PostgreSQL thật đọc được dữ liệu qua trang kỹ thuật; API kiểm tra `200`/`503`; 3 test Vitest và 1 Playwright đạt. Demo reset hai lần cho cùng bản ghi, từ chối cấu hình ngoài demo. | Chưa có PR/CI trên GitHub; T04 vẫn mở. | Review T03 với A trước; tách phần CI và demo khi các phụ thuộc sẵn sàng. |

| 2026-12-20 | T05/T06 · Hoàn thiện và kiểm tra cục bộ | 38 Vitest; 6 Playwright trên desktop/mobile trên cả DB test và DB demo; reset lặp và ba ca từ chối đạt. Kiểm tra nền Phase 2: xác minh email, phiên HttpOnly, hồ sơ riêng, lời mời/thu hồi và đăng xuất mọi phiên đạt. | Chưa có CI GitHub; T04/T05 chưa đóng. Kết quả tự động là bằng chứng kỹ thuật, không phải phê duyệt PR hoặc xác nhận thay cho A. | Mở PR T05 trước; nghiệm thu T06 khi hết phụ thuộc. Phase 2 tiếp tục thêm E2E cho các chức năng chưa triển khai. |

| 2026-12-20 | T08/T10/T12 · Triển khai Phase 2 theo xác nhận của B | PostgreSQL thật: 10 Playwright desktop/mobile, 8 lượt lặp riêng Phase 2, 38 Vitest, lint và build đạt; kiểm tra hồi quy tài khoản và gian hàng qua trình duyệt đạt. | Chưa push/PR/CI; Google OAuth thật chưa thử, không ghi nhận thay A. | Đưa lên PR theo thứ tự phụ thuộc; kiểm tra lại mã kết hợp khi tích hợp. |

| 2026-12-20 | T14/T16/T18 · Tích hợp Phase 3 cục bộ | PostgreSQL: 12 Playwright desktop/mobile, 38 Vitest, lint và build đạt. Có ảnh luồng Producer và video Chrome MCP cho trang công khai. | Chưa push, chưa CI và chưa review; ảnh công khai dùng ảnh mẫu, không upload Cloudinary. | Review migration và luồng Phase 3 sau khi tích hợp Phase 1–2. |

| 2026-12-20 | Phase 4–6 · Triển khai tích hợp cục bộ | 16 Playwright desktop/mobile, 39 Vitest, lint, migration và build đạt. Có minh chứng ở `tests/evidence/TV_B/Phase-4-5-6`: sản phẩm/SKU, HTX, phân xử bán trùng, lô/QR, báo giá/FEFO, OCOP giả lập và tìm kiếm. | Chưa review, chưa dùng Cloudinary; chưa đủ mọi tiêu chí của T28/T34/T36, không đánh dấu Hoàn tất. | Hoàn thiện theo checklist nghiệm thu trước khi tách PR. |

| 2026-12-20 | Phase 4–6 · Rà nghiệm thu và bàn giao | 16 Playwright, 40 Vitest, migrate, lint và build đạt local. Bàn giao theo từng Issue ở `tests/evidence/TV_B/Phase-4-5-6/ban-giao.md`. | Không đánh dấu Hoàn tất khi Phase 1–3 chưa merge và các Issue chưa review/đóng. | Review mã và minh chứng; giữ checklist cho ticket liên quan. |

| 2026-12-20 | T28 · Nghiệm thu kỹ thuật trước review | 16 Playwright desktop/mobile, 40 Vitest, migration, lint và build đạt. Ảnh/video/log FEFO tại `tests/evidence/TV_B/Phase-4-5-6`. | T25 #26 và T26 #27 còn mở; giá/hạn cận hạn mới hiện trong kho, chưa đủ phía người mua. Chưa có review A; T38 vẫn bị chặn. | Đối chiếu quy tắc giá cận hạn với A/T31, review T28 và đóng đúng phụ thuộc trước khi triển khai tranh chấp tồn trên PostgreSQL. |

| 2026-12-21 | Phase 7 · T38/T40/T42/T44 | Mã cục bộ `feature/t38-phase-7`; migrate, seed, lint, build, 44 Vitest và 18 Playwright đạt. Minh chứng `tests/evidence/TV_B/Phase-7`. | Chưa review A, chưa merge/push; T28 và các Issue phụ thuộc chưa đóng. VNPAY mới mô phỏng, chưa nghiệm thu sandbox bên ngoài. | A kiểm tra hợp đồng T39/T40, COD và lựa chọn phương thức thanh toán; nghiệm thu trên PR sau khi đồng bộ nền. |

| 2026-12-21 | Phase 8 · T46/T48/T50/T52/T54 | 50 Vitest, 18 Playwright desktop/mobile, migrate, seed, lint và build đạt. Minh chứng `tests/evidence/TV_B/Phase-7-8-9`. | Mã chưa commit/push, chưa review A; vận chuyển và hoàn đều mô phỏng, bàn giao giao thiếu, lịch chạy, tự hoàn thành và đối soát. | A chạy lại theo checklist; dùng lô thực xuất và khoản hoàn khi nối T56/T58/T60. |

| 2026-12-21 | Phase 9 · T56/T58/T60/T62 | 52 Vitest, 20 Playwright desktop/mobile, migrate, seed, lint, build đạt; ảnh/video và tệp Excel/PDF mẫu ở `tests/evidence/TV_B/Phase-7-8-9`. | Chưa commit/push hay review A. Chi trả mô phỏng; lịch bên ngoài, dashboard A và 8 báo cáo vận hành cần đối chiếu. | A kiểm thử lại trên PR sau khi đồng bộ các nhánh nền; giữ Issues mở tới nghiệm thu. |

| 2026-12-21 | Phase 7–9 · Rà soát trước nghiệm thu A | PostgreSQL mới: 53 Vitest, 20 Playwright desktop/mobile, migration `0018`, seed, lint, build đạt. Ràng tỉnh vào địa chỉ, kiểm tra giữ đủ lô khi nhận kết quả thu, thêm seed demo và phiếu nghiệm thu. | Còn review chéo, PR nền, VNPAY Sandbox nếu cần, và các phần gắn với A ghi trong `docs/nghiem-thu-phase-7-9.md`. | A chạy phiếu nghiệm thu; không đóng ticket khi chưa review. |

| 2026-12-21 | Phản hồi review A · #88/#89/#90/#92 | Bổ sung OpenAPI, khóa địa phương HTX, sửa race khi chờ bản nháp, tạm giữ OCOP, trả theo thực giao, thu COD bổ sung và vai trò checkout. #88–#90 CI đạt; bản tích hợp trên PostgreSQL mới: migration `0019`, seed, lint, build, 69 Vitest và 20 Playwright đạt. | Còn nghiệm thu VNPAY Sandbox qua nhà cung cấp; nội dung T34/T36 ghi phụ thuộc và phần chưa làm, không đóng Issue. | Nhờ A review lại đúng commit và merge theo thứ tự nhánh nền. |

| 2026-12-21 | T16 · Xử lý nhận xét lần hai trên [PR #89](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/89) | Giữ bản duyệt cũ nếu HTX đổi tỉnh hoặc loại chủ thể khi còn thành viên; thử cả hai thứ tự duyệt lại và nhận thành viên. PostgreSQL 17: 46 Vitest, 12 Playwright desktop/mobile, lint và build đạt. | Chờ A review lại. | Kiểm tra CI của bản sửa trước khi ghép. |

| 2026-12-21 | T18/T32/T34/T36 · Sửa theo review #90 | Bổ sung SKU và OCOP công khai cho gian hàng/HTX, gợi ý danh mục khi tìm không có kết quả; 44 Vitest và 18 Playwright desktop/mobile đạt trên PostgreSQL 17 trước ghép bản sửa #89. Tách cách thử phần đã có và các ca nghiệm thu sau tại `docs/ban-giao-t34-t36.md`. | T34 còn quản trị nội dung/Zalo trực tiếp. T36 còn bài viết, bán chạy từ dữ liệu đơn và giỏ demo; chưa ghi nhận hoàn tất. | Kiểm tra lại sau khi ghép #89, gửi A review #90. |
| 2026-12-23 | A bàn giao kết quả đối chiếu T44, T48, T50, T52, T56 | [CI sau merge #103](https://github.com/tranducanhyn99-prog/ocop-marketplace/actions/runs/51228045259) đạt. Đã xác minh đóng #45, #51, #57. | #49 và #53 còn thiếu lịch sử xử lý. | B bổ sung các mốc liên hệ, phản hồi và quyết định chuyển cấp để A kiểm tra lại. |

<!-- Mẫu để sao chép vào cuối bảng khi có hoạt động mới
| YYYY-MM-DD | Txx · Triển khai hoặc review | Kết quả, liên kết PR hoặc kiểm thử | Trở ngại và người hỗ trợ hoặc — | Hành động tiếp theo |
-->
