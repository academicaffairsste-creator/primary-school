# 00 · Bảng trạng thái — Sprout

> **2026-12-25 (yêu cầu GV):** đã bỏ toàn bộ "Bàn giao lên lớp 6" (route, phiếu, hạn bàn giao, thống kê Báo cáo, nhắc Trang chủ); Dexie v9 xoá bảng `handovers`. Các dòng nhắc bàn giao bên dưới là lịch sử quyết định, không còn hiệu lực. Chi tiết: `04-dev-log.md` mục "Gỡ bàn giao lớp 6".

Cập nhật: 2026-12-02 · Người viết: project-manager · Quy trình: `.claude/skills/build-school-web/SKILL.md`

## 1. Đang ở đâu

**Milestone hiện tại: M1 — Khung app + Trang chủ: Code xong, đang QA (qa-reviewer).**
Vừa có thêm: QĐ 20 (tuần 1 bắt đầu 07/09/2026 → 30/11–04/12/2026 là Tuần 13), QĐ 21 (người dùng duyệt lộ trình M1–M9, giữ nguyên) và **QĐ 22** (thiết kế lại trang đăng nhập theo bố cục `morning.jpg`, liquid glass phải thấy rõ), ghi vào `01-spec.md` mục 2.

| Phase | Agent | Trạng thái | Bằng chứng |
|---|---|---|---|
| 1. Kế hoạch | product-planner | **Xong v2**, lộ trình M1–M9 **người dùng đã duyệt** (QĐ 21; câu hỏi mở 10 đã đóng) | `_workspace/01-spec.md` |
| 2. Nội dung | curriculum-analyst | **Xong** phần danh sách bài (Toán 75, TV 66, MT 32; cả 3 JSON `status: complete`). Còn thiếu `objectives` Toán/TV (D12) | `_workspace/02-curriculum-map.md`, `_workspace/02-data/*.json` (đã chép sang `src/data/curriculum/`) |
| 3. Thiết kế | ui-ux-designer | **Xong** v1.1, người dùng đã duyệt (QĐ 12). **Cần cập nhật** theo QĐ 14–20 trước M2; §7.1/§2.8 đăng nhập **đã bị QĐ 22 thay thế** (cập nhật sau khi code xong, D14) | `_workspace/03-design.md` |
| 4. Lập trình M1 | web-developer | **Code xong** | `_workspace/04-dev-log.md` (build/test/lint/tsc pass, xem mục 2) |
| 5. Kiểm thử M1 | qa-reviewer | **Đang làm** | Chưa có `_workspace/05-qa-report.md` |

## 2. Build / test / QA gần nhất

Nguồn: `04-dev-log.md` dòng 11–14 (web-developer tự chạy, QA chưa xác nhận lại).
- `npm run build`: Pass — Next.js 16.4.6 (Turbopack), TypeScript pass, 16 route.
- `npm test` (Vitest 5.1.2): Pass — 3 file, 55 test.
- `npm run lint`: Pass, 0 lỗi, 0 cảnh báo.
- `npx tsc --noEmit`: Pass.
- Giới hạn tự ghi nhận (dev-log dòng 203): chưa có test component UI; chưa thử Safari/Firefox, iPad thật, phóng to 200%, trình đọc màn hình.
- QA: chưa có kết luận (`05-qa-report.md` chưa tồn tại).

## 3. Quyết định đang chờ người dùng

1. **Mẫu "Sổ chủ nhiệm"** (spec mục 11 câu 7): trường dùng mẫu nào? *Đề xuất:* làm bản in tổng hợp chuẩn (danh sách HS, PH, điểm danh theo tháng, nhận xét, ghi chép họp PH), bật/tắt mục trong Cài đặt; người dùng gửi mẫu của trường trước M4 nếu có.
2. **Kế hoạch giáo dục cá nhân của GV**: Điều lệ 2026 bỏ khỏi danh mục, nhưng một bài báo nói thanh tra vẫn có thể đòi (CV 5512). *Đề xuất:* không làm (theo QĐ 15); người dùng hỏi lại BGH.
3. **Phần mềm học bạ số của trường** (spec mục 11 câu 9: SMAS/VnEdu/CSDL ngành…)? *Đề xuất:* M5 xuất Excel/CSV định dạng chung; định dạng riêng làm khi người dùng gửi file mẫu.

*Đã đóng 2026-12-02:* thứ tự milestone (QĐ 21); ngày bắt đầu tuần 1 (QĐ 20).

## 4. Rủi ro / việc bị chặn

| # | Rủi ro | Cách gỡ |
|---|---|---|
| R1 | Số Điều/khoản và con số (35 HS, mốc chuyển trường, hạn bàn giao) lấy từ báo, chưa đối chiếu văn bản gốc | Đã chốt: mọi con số nằm trong cấu hình sửa được, ghi nguồn. product-planner đối chiếu TT15/2026 gốc khi có |
| R2 | Ngày hiệu lực TT89/2026 chưa xác minh | Đã đánh dấu "chưa xác minh" trong spec mục 9. Kiểm tra trước M5 |
| R3 | Giáo án (M3) cần `objectives` Toán/TV, hiện rỗng | Giao curriculum-analyst (T4); spec có phương án dự phòng (ô để trống cho GV gõ) nên M3 không bị chặn |
| R4 | Design chưa có QĐ 14–20 (36 HS, Tuần 12, xoá HS mất hồ sơ…) | M1 đã tự xử lý (dev-log R1, R5, D9); ui-ux-designer sửa D6–D11, D13 trước khi code M2 |
| R5 | Xoá học sinh trong design xoá cả điểm danh/nhận xét, mâu thuẫn QĐ 18 | ui-ux-designer tách "Xoá (nhập nhầm)" và "Chuyển đi" trước khi code M2 (D9) |
| R7 | QĐ 22: kính trong suốt 10–25% + chữ trắng dễ tụt dưới AA trên vùng ảnh sáng (sóng, bầu trời trong `morning.jpg`) | Lớp phủ tối nhẹ sau kính; qa-reviewer đo tương phản ở điểm sáng nhất của nền, cả ngày lẫn đêm; fallback `--glass-solid` khi không có backdrop-filter / reduced-transparency |
| R6 | Sổ theo dõi kết quả (M5) có thể chưa kịp cuối HK1 (khoảng 01/2027) | Người dùng đã biết và chọn giữ thứ tự (QĐ 21). Không cần xử lý thêm |

## 5. Lộ trình

Đã chốt (QĐ 21), xem `01-spec.md` mục 8: M1 Khung → M2 Lớp/HS/Điểm danh/Chuyển trường → M3 Giáo án → M4 Nhập/xuất + Sổ chủ nhiệm → M5 Sổ theo dõi kết quả → M6 Lịch dạy → M7 Học liệu + Bài tập → M8 Bàn giao lớp 6 → M9 Đăng nhập thật. (Đề xuất cũ của PM ở mục này đã được product-planner đưa vào bảng v2.)

## 6. Điểm lệch giữa tài liệu

**PM đã sửa trực tiếp (ghi chú trạng thái lỗi thời):**
- `03-design.md` dòng 3: "chờ người dùng duyệt mục 11" → đã duyệt (QĐ 12).
- `03-design.md` dòng 15, 301, L26: slogan cũ → "Grow every lesson" (QĐ 12).
- `03-design.md` L8, L15: "cần người dùng xác nhận" → đã chốt (QĐ 12).
- `03-design.md` §8.2: "Toán 5, Tiếng Việt 5 đang `pending`" → đã có 75/66 bài, chưa có `objectives`.
- `03-design.md` số quyết định lệch so với spec: QĐ 12 → 11; QĐ 11 → 13.
- `01-spec.md` dòng 3: trạng thái "bản nháp" → đã duyệt; TT89 "hiệu lực 01/12/2026" → chưa xác minh.
- **2026-12-02 (QĐ 20, 21):** `01-spec.md` dòng 3 (milestone "chờ duyệt" → đã duyệt), mục 4 US Lịch dạy ví dụ tuần (Tuần 12 → Tuần 13), mục 8 câu dẫn bảng + demo M6 + ghi chú M4↔M5, mục 9 dòng khung năm học, mục 11 câu 10 (đóng). Ví dụ "Toán 5 · Tuần 12" (US giáo án, demo M3) giữ nguyên vì là tuần chương trình SGK, không gắn ngày.

**Giao agent sửa (nội dung chuyên môn):**

| # | File · vị trí | Lệch | Agent |
|---|---|---|---|
| D1–D5 | `01-spec.md` | (36 HS, thiếu US QĐ 15–19, mục "Học sinh", tên cũ, QĐ 16) | product-planner — **Đã xử lý 2026-12-02** |
| D6 | `03-design.md` dòng 22, 207, 796, 833–834, 949–950, 984, 1094–1116, 1132, 1136, 1256, 1272, 1310, 1332, 1387, 1414 | Lớp mẫu 36 HS, "34/36" — trái QĐ 14 | ui-ux-designer |
| D7 | `03-design.md` dòng 1207, 1380 | Microcopy "Một câu ngắn mỗi tuần là đủ" — trái QĐ 16 | ui-ux-designer |
| D8 | `03-design.md` §8 Sổ theo dõi (dòng 1291–1333) | Phân bố điểm cả lớp, bảng điểm công khai — rà theo QĐ 16 (che kết quả khi chiếu); thiếu "Miễn", đề chung, ô HTCT (QĐ 17) | ui-ux-designer |
| D9 | `03-design.md` §7.3 dòng 1169–1172 | "Xoá học sinh" xoá cả hồ sơ — cần luồng "Chuyển đi/Chuyển đến" giữ hồ sơ (QĐ 18) | ui-ux-designer |
| D10 | `03-design.md` (chưa có) | Màn/luồng mới: Cài đặt "Sĩ số tối đa" + cảnh báo (QĐ 14), Xuất Sổ chủ nhiệm (QĐ 15), Phiếu bàn giao lớp 6 (QĐ 19) | ui-ux-designer |
| D11 | `03-design.md` dòng 1400 | Thanh trên điện thoại ghi logo "L" (tên cũ) | ui-ux-designer |
| D12 | `02-curriculum-map.md` §7 mục 1 | Toán/TV `objectives: []` — cần cho M3 Giáo án | curriculum-analyst |
| D13 | `03-design.md` dòng 1336 | Lịch dạy "Tuần 12", phụ đề "30/11 – 04/12/2026" — theo QĐ 20 tuần này là **Tuần 13**. (Dòng 1359 "Mĩ thuật 5 · Tuần 12" là tuần chương trình, xem lại cho khớp nếu muốn ví dụ là tuần hiện tại.) `00-wireframe-template.html` dòng 249, 276 cũng còn "Tuần 12" — là wireframe gốc tham khảo, không sửa | ui-ux-designer |
| D14 | `03-design.md` §7.1 (dòng 1018 trở đi) và §2.8 bảng token kính (dòng 337–351: `--glass-tint` trắng .80/.72, đêm .74/.70; `--glass-text` `#0f1b33` ban ngày; mục 304–305 thẻ đăng nhập) | Bố cục "thẻ đăng nhập" + kính đục 70–80% — **bị QĐ 22 thay thế** (bố cục morning.jpg: nav trên, tấm kính lớn trái, linh vật phải, thanh số liệu đáy; kính 10–25%, chữ trắng). Banner "glass-lite" Trang chủ không thuộc QĐ 22 | ui-ux-designer — **làm sau khi web-developer xong T8**, ghi lại đúng token/bố cục đã code |
| — | `04-dev-log.md` D9 | Mâu thuẫn ngày bắt đầu tuần (spec "Tuần 12" ↔ app Tuần 13) | **Đã chốt theo QĐ 20**: app dùng 07/09/2026 là đúng, không cần sửa code |

Khớp, không lệch: tên Sprout, màu `#115229`/`#2A9A5A`/`#A3D96B`; thang T/H/C và Tốt/Đạt/Cần cố gắng; tổng bài 75/66/32; sĩ số 35 (spec ↔ dev-log R1); ngày bắt đầu tuần 07/09/2026 (spec QĐ 20 ↔ dev-log D9 ↔ design §7.6 Cài đặt).

## 7. Kế hoạch giao việc (orchestrator thực thi)

| # | Agent | Milestone | Đầu vào | Đầu ra | Tiêu chí xong | Song song? |
|---|---|---|---|---|---|---|
| T5 | qa-reviewer | M1 (đang chạy) | `01-spec.md` (QĐ 1–21), `03-design.md`, `04-dev-log.md`, mã nguồn | `_workspace/05-qa-report.md` | Kết luận ĐẠT/CHƯA ĐẠT theo tiêu chí M1, có số liệu build/test chạy lại | Đang chạy |
| T3 | ui-ux-designer | Cập nhật design cho M2+ | `01-spec.md` v2 (QĐ 14–21), `03-design.md`, mục 6 file này | `03-design.md` | Sửa D6–D11, D13; wireframe Chuyển trường, Xuất Sổ chủ nhiệm, cấu hình sĩ số; Sổ theo dõi có Miễn/đề chung/HTCT, chế độ che kết quả | **Song song với T5** (không ghi cùng file) |
| T4 | curriculum-analyst | Chuẩn bị M3 | `02-curriculum-map.md`, ảnh trang trong `_workspace/02-pages/` (orchestrator xuất) | `02-data/curriculum-toan-5.json`, `curriculum-tieng-viet-5.json`, `02-curriculum-map.md` | `objectives` Toán/TV không rỗng, tự viết lại; `id`, schemaVersion không đổi | **Song song với T5, T3**. web-developer chép lại JSON sang `src/data/curriculum/` sau |
| T6 | project-manager | Cuối M1 | toàn bộ `_workspace/` | `00-status.md` | Cập nhật số liệu QA thật, đóng M1 nếu ĐẠT | Sau T5 |
| T7 | web-developer | Sửa lỗi M1 (nếu QA CHƯA ĐẠT) rồi M2 | `05-qa-report.md`; sau đó `03-design.md` đã cập nhật (T3) | mã nguồn, `04-dev-log.md` | Lỗi QA đóng; M2 theo spec mục 8 | Sau T5 (sửa lỗi); M2 sau T3 + người dùng duyệt design |
| T8 | web-developer | M1 (gộp với sửa lỗi QA ở T7) | `01-spec.md` QĐ 22 (+QĐ 10, 12), `design/landing-page/morning.jpg`, `afternoon.jpg`, `03-design.md` §2.8 (cấu trúc lớp `.sp-glass`, fallback), `05-qa-report.md` | mã nguồn trang `/login`, `04-dev-log.md` (ghi token kính thực tế, số đo tương phản) | Bố cục đủ 4 vùng theo QĐ 22; kính 10–25% nhìn rõ blur/viền gradient/specular; ngày/đêm theo giờ thực vẫn chạy; tương phản chữ ≥ 4.5:1 (đo); fallback backdrop-filter + reduced-transparency; build/test/lint pass | Sau T5; **cùng lượt với T7** (cùng ghi mã nguồn + dev-log, không tách song song) |
| T9 | qa-reviewer | M1 (kiểm lại) | `04-dev-log.md` sau T7/T8 | `05-qa-report.md` | Lỗi QA cũ đóng; `/login` đạt tiêu chí T8 (có ảnh chụp ngày/đêm, số đo AA) | Sau T7+T8 |
| T10 | ui-ux-designer | Đồng bộ thiết kế (D14) | `04-dev-log.md` (phần /login), `01-spec.md` QĐ 22 | `03-design.md` §7.1, §2.8 | §7.1/§2.8 khớp với bản đã code; ghi chú "thay thế theo QĐ 22" | Sau T8. Ghi cùng file với T3 → **không chạy song song với T3** (gộp vào T3 nếu T3 chưa chạy) |

**Điểm dừng chờ người dùng duyệt:** cuối M1 (sau T9/T6, gồm duyệt giao diện đăng nhập mới), sau T3+T10 (thiết kế cập nhật), trước khi bắt đầu M2.
