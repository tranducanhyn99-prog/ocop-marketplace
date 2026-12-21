# Nhật ký tiến độ · Thành viên B

[Quy tắc ghi tiến độ](../SPEC.md#ghi-tiến-độ) · [Phân công 10 phase](../SPEC.md#phân-công-10-phase) · [Nhật ký A](A.md) · [GitHub Issues](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/1)

**Phụ trách 34 ticket** · Người review chéo **A** · Tài khoản GitHub chưa gán.

## Bảng công việc

Cập nhật **Trạng thái** và **Bằng chứng** trên dòng tương ứng. Dùng liên kết tới nhánh, pull request, nguyên mẫu hoặc kết quả kiểm thử. Đối chiếu mục **Blocked by** trên GitHub khi nhận việc. Mỗi lần thay đổi, thêm một dòng vào [nhật ký theo ngày](#nhật-ký-theo-ngày).

| Phase | Ticket | Công việc | Trạng thái | Bằng chứng |
| :---: | --- | --- | --- | --- |
| 01 | [T03 · #4](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/4) | Khởi tạo ứng dụng và môi trường Docker | Hoàn tất | [PR #72](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/72) đã merge, Issue #4 đã đóng |
| 01 | [T05 · #6](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/6) | Thiết lập kiểm thử tự động và CI | Chờ review | Commit `3aabd3b`: lint/build, 38 Vitest và 6 Playwright đạt local; chưa chạy GitHub Actions |
| 01 | [T06 · #7](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/7) | Hoàn thiện môi trường demo ban đầu | Chờ phụ thuộc | DB demo riêng; reset lặp, ba ca từ chối và 6 Playwright đạt local; còn chờ T04/T05 |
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
| 05 | [T28 · #29](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/29) | Tính tồn khả dụng, cảnh báo và đề xuất lô FEFO | Chờ review | E2E theo ETA; mẫu giữ/phân bổ không trừ hai lần, giao dịch thật ở T38 |
| 05 | [T30 · #31](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/31) | Cách ly lô và hiển thị cảnh báo thu hồi | Chờ review | E2E QR công khai sau cách ly; đối chiếu đơn thực xuất ở T50 |
| 06 | [T32 · #33](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/33) | Tìm kiếm tiếng Việt theo ba nhóm kết quả | Đang làm | #90: gợi ý sản phẩm/danh mục công khai khi rỗng; còn gợi ý khi nhập |
| 06 | [T34 · #35](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/35) | Tuyển chọn bộ sưu tập và chia sẻ sản vật | Đang làm | Bộ sưu tập và chia sẻ P0; còn quản trị nội dung và chia sẻ trực tiếp qua Zalo |
| 06 | [T36 · #37](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/37) | Hoàn thiện trang chủ và điều hướng mua sắm | Đang làm | Khối dữ liệu đã duyệt; còn khối bài viết (T34), bán chạy từ đơn và giỏ dữ liệu demo |
| 07 | [T38 · #39](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/39) | Giữ và phân bổ tồn an toàn khi có tranh chấp | Chờ phụ thuộc | — |
| 07 | [T40 · #41](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/41) | Xác nhận đặt hàng và lưu từng đơn độc lập | Chờ phụ thuộc | — |
| 07 | [T42 · #43](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/43) | Thanh toán trực tuyến và đối chiếu giao dịch mẫu | Chờ phụ thuộc | — |
| 07 | [T44 · #45](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/45) | Xử lý hết hạn thanh toán và kết quả đến muộn | Chờ phụ thuộc | — |
| 08 | [T46 · #47](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/47) | Đổi địa chỉ và tự hủy đến lúc bàn giao | Chờ phụ thuộc | — |
| 08 | [T48 · #49](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/49) | Xử lý đơn khi chứng nhận OCOP hết hiệu lực | Chờ phụ thuộc | — |
| 08 | [T50 · #51](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/51) | Truy ngược đơn và thông báo thu hồi theo lô | Chờ phụ thuộc | — |
| 08 | [T52 · #53](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/53) | Đổi trả một phần và xử lý tranh chấp | Chờ phụ thuộc | — |
| 08 | [T54 · #55](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/55) | Hoàn tiền mô phỏng theo đơn và dòng hàng | Chờ phụ thuộc | — |
| 09 | [T56 · #57](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/57) | Tính tiền hàng thực bán và hoa hồng | Chờ phụ thuộc | — |
| 09 | [T58 · #59](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/59) | Đối soát và mô phỏng chi trả hằng tuần | Chờ phụ thuộc | — |
| 09 | [T60 · #61](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/61) | Đối chiếu đóng góp theo thành viên HTX | Chờ phụ thuộc | — |
| 09 | [T62 · #63](https://github.com/tranducanhyn99-prog/ocop-marketplace/issues/63) | Xuất sáu báo cáo tài chính, HTX, kho và hậu mãi | Chờ phụ thuộc | — |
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

| 2026-12-21 | T16 · Xử lý nhận xét lần hai trên [PR #89](https://github.com/tranducanhyn99-prog/ocop-marketplace/pull/89) | Giữ bản duyệt cũ nếu HTX đổi tỉnh hoặc loại chủ thể khi còn thành viên; thử cả hai thứ tự duyệt lại và nhận thành viên. PostgreSQL 17: 46 Vitest, 12 Playwright desktop/mobile, lint và build đạt. | Chờ A review lại. | Kiểm tra CI của bản sửa trước khi ghép. |

| 2026-12-21 | T18/T32/T34/T36 · Sửa theo review #90 | Bổ sung SKU và OCOP công khai cho gian hàng/HTX, gợi ý danh mục khi tìm không có kết quả; 44 Vitest và 18 Playwright desktop/mobile đạt trên PostgreSQL 17 trước ghép bản sửa #89. Tách cách thử phần đã có và các ca nghiệm thu sau tại `docs/ban-giao-t34-t36.md`. | T34 còn quản trị nội dung/Zalo trực tiếp. T36 còn bài viết, bán chạy từ dữ liệu đơn và giỏ demo; chưa ghi nhận hoàn tất. | Kiểm tra lại sau khi ghép #89, gửi A review #90. |

<!-- Mẫu để sao chép vào cuối bảng khi có hoạt động mới
| YYYY-MM-DD | Txx · Triển khai hoặc review | Kết quả, liên kết PR hoặc kiểm thử | Trở ngại và người hỗ trợ hoặc — | Hành động tiếp theo |
-->
