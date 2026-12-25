# Sprout · Mockup HTML tĩnh — Đợt 1/2

> **Cập nhật 2026-12-25:** đã bỏ toàn bộ phần "Bàn giao lên lớp 6" theo yêu cầu GV (app chỉ dành cho tiểu học). Đã gỡ `ban-giao.html`, `ban-giao-phieu.html` và các liên kết/thẻ tới chúng trong `index.html`, `lop-hoc.html`, `bao-cao.html`. `cai-dat.html` còn ô "Hạn bàn giao" (id `han-ban-giao`) chỉ là mockup cũ, KHÔNG làm theo. Các dòng nhắc bàn giao bên dưới giữ lại làm lịch sử.

Ngày: 2026-12-02 · Người làm: ui-ux-designer · Phạm vi: các trang M2 (lớp, học sinh, hồ sơ, điểm danh, tìm kiếm) + CSS/khung dùng chung cho đợt 2.
Đây là **mockup để duyệt giao diện**, không phải code app. Không sửa `03-design.md` và `src/` trong đợt này.

## 1. Danh sách file

| File | Nội dung | Milestone |
|---|---|---|
| `index.html` | Mục lục mọi trang (đợt 1 + đợt 2, link sẵn, trang chưa có ghi "Đợt 2 – đang làm") | — |
| `sprout.css` | Token (chép từ `src/app/globals.css`), khung app, component, responsive, che kết quả, in ấn | — |
| `mock.js` | JS tối thiểu: vẽ icon Lucide, công tắc che kết quả (nhớ qua localStorage), tab, đổi biến thể/modal | — |
| `_shell.html` | Khung app rỗng: sidebar 9 mục, topbar, thanh tab dưới. **Đợt 2 copy file này** | — |
| `thanh-phan.html` | Bảng tra component + mọi trạng thái + tỉ lệ tương phản | — |
| `lop-hoc.html` | Lớp học của tôi: thẻ 5A/5B/5C, xem nhanh danh sách 5A; trạng thái tải/rỗng/lỗi; modal Thêm lớp | M2 |
| `danh-sach-hs.html` | Danh sách 35 HS lớp 5A; lọc Tất cả / Cần quan tâm / Tổ / Đã chuyển đi; menu dòng | M2 |
| `danh-sach-hs-modal.html` | Modal Thêm HS (Chuyển đến), cảnh báo 36/35, Sửa HS, Chuyển trường, toast Hoàn tác, Xoá (nhập nhầm), lỗi lưu | M2 |
| `ho-so-hs.html` | Hồ sơ Nguyễn Minh Khang + biến thể hồ sơ đã chuyển đi | M2 (thẻ kết quả M5, Xuất PDF M4) |
| `diem-danh.html` | Điểm danh nhanh 35 em, bấm thử được | M2 |
| `tim-kiem.html` | Kết quả tìm "khang" (không dấu) + dropdown nhanh, không có kết quả, đang tìm | M2 (nhóm Giáo án M3, Học liệu M7) |

Xem: mở file bằng Chrome/Edge. Cần mạng cho Google Fonts và Lucide CDN; mất mạng thì chữ dùng font hệ thống, icon không hiện, bố cục giữ nguyên. Thanh đen ở đáy trang = công cụ xem trạng thái; khung tím nét đứt = ghi chú thiết kế (cả hai ẩn khi in).

## 2. Quy ước CSS cho đợt 2

1. **Khung**: copy `_shell.html`. Giữ `<head>` (font + `sprout.css` + Lucide + `mock.js`). Đặt `aria-current="page"` cho mục nav đúng (Giáo án, Sổ điểm, Thư viện, Lịch dạy, Bài tập, Phụ huynh, Báo cáo; Cài đặt không có mục nav, mở bằng bánh răng). Đổi tiêu đề ở `.topbar-mobile .title` và `<title>`.
2. **Không thêm màu mới.** Dùng biến `--color-*` (cùng tên với lớp Tailwind của app). Nếu buộc phải thêm cặp màu, tính tương phản rồi ghi vào mục 4.
3. **Class chính**:
   - Bố cục: `.page-head`, `.crumbs`, `.with-rail` (cột phải 300), `.card`, `.card-title`, `.row`, `.stack`, `.grow`, `.mt-*`.
   - Nút `.btn` + `-primary | -soft | -outline | -ghost | -danger | -danger-outline | -dashed`, cỡ `.btn-lg`, `.btn-icon`.
   - Chip `.chip` + `.tone-*`; tag HS `.chip.tag-positive | tag-support | tag-neutral`; trạng thái HS `.status-studying | -in | -out`; cờ GV `.flag`; mức đánh giá `.level.positive | standard | support | none`.
   - Lọc `.filter-chip[aria-pressed]`; tab `.tabs` / `.tabs-line` + `[role=tab][aria-selected]`; `.seg` (radio), `.switch[role=switch]`.
   - Form `.field`, `.label`, `.input`, `.select`, `.textarea`, `.hint`, `.has-error` + `.error-text`, `.form-grid`, `.check`.
   - Bảng `.tbl` (+ `.stack-sm` để thành thẻ ở < 768), `.tbl-wrap.scroll`, `.person`, menu dòng `details.menu-wrap > .menu`.
   - Modal `.modal-layer > .modal` (+ `.modal-wide` 640, `.sheet-handle`), toast `.toast-stack > .toast-*`, hộp `.alert-*`, rỗng `.empty` / `.empty-inline`, tải `.skeleton`, `.spinner`, placeholder `.ph`.
   - Điểm danh: `.att-grid`, `.att[data-state=C|P|K|M]`, ô tuần `.week > .wd.wd-C|P|K|M|future|today`, thanh `.sticky-bar`.
4. **Dữ liệu nhạy cảm** (mức, điểm, nhận xét, SĐT, tag, cờ, lý do vắng/cần quan tâm): bọc trong `.sensitive`. Nếu phần tử chứa chữ trực tiếp, bọc chữ trong `<span>` (CSS ẩn con và hiện "•••"). Bộ phận chỉ dùng khi không che: `.hide-when-masked`. Băng nhắc ở đầu trang: `.alert.alert-mask.mask-banner`.
5. **Trạng thái/biến thể** không cần JS riêng: phần tử `id="x" data-variant-group="g"` + nút `data-show="x" data-group="g"` (thêm `aria-pressed` nếu là nút bật/tắt). `data-show="none"` để đóng hết.
6. **Responsive**: ≥ 1280 sidebar 220; 768–1279 rail 72 (`.hide-lg` ẩn, `.only-lg` hiện); < 1024 `.hide-md`; < 768 ẩn sidebar + topbar, hiện `.topbar-mobile` + `.tabbar`, modal thành bottom sheet, `.hide-sm`.
7. **In ấn**: `@media print` đã ẩn sidebar/topbar/ghi chú, khổ A4 dọc lề 14 mm. Trang in của đợt 2 thêm `.no-print` cho phần điều khiển.
8. **Vùng bấm ≥ 44px, chữ ≥ 12px**: mọi `.btn`, `.btn-icon`, `.filter-chip`, `.pill-btn`, ô nhập đều ≥ 44. Đừng ghi đè `min-height` nhỏ hơn.

### Dữ liệu mẫu dùng chung (giữ nhất quán ở đợt 2)

- **GV**: Cô Lan Anh (Trần Lan Anh), GV chủ nhiệm 5A; dạy Khoa học ở 5B, 5C. Học kỳ 1 · 2026–2027. Hôm nay **Thứ Tư 02/12/2026 · Tuần 13** (tuần 1 = 07/09/2026).
- **Lớp**: 5A Phòng 201, **35/35** đang học; 5B Phòng 203 (**36/35** chỉ để minh hoạ cảnh báo, seed thật 35); 5C Phòng 204, 33/35. Tổng 104.
- **35 HS 5A**: đúng thứ tự `src/data/sample/students-5a.ts`; Tổ 1 = 01–09, Tổ 2 = 10–18, Tổ 3 = 19–27, Tổ 4 = 28–35. Mã `5A-0xx`. Cần quan tâm (gắn cờ): 04 Phạm Đức Anh, 12 Lý Hoàng Nam, 25 Hà Minh Châu.
- **Điểm danh hôm nay** (đã lưu 07:32): 03 Lê Gia Hân **P** (Ốm), 04 Phạm Đức Anh **K**, 22 Lâm Tuấn Kiệt **M** (muộn, tính có mặt) → **33/35**. Tuần 13: Đức Anh 30/11 P, 01/12 K; Huỳnh Bảo Châu 01/12 P.
- **Chuyển trường**: 35 Đặng Phương Nhi **chuyển đến 05/10/2026** (từ Trường Tiểu học Sao Mai); **Phùng Gia Khang** (5A-036) **đã chuyển đi 02/10/2026** đến Trường Tiểu học Ánh Dương (không tính sĩ số).
- **Hồ sơ Nguyễn Minh Khang**: 5A-001, sinh 01/01/2015, Nam, Tổ 1; tag Chăm chỉ, Cần luyện đọc; mẹ Phạm Thu Hà, SĐT giả `0123100137` (hiện "0123 ••• 137"); nhận xét 28/11, 14/11, 02/11 (lấy từ seed); đi học T9 18/18, T10 21/22 (P 15/10), T11 21/21 (muộn 19/11), T12 2/2. Giữa HK1: Toán T·9, Tiếng Việt H·7, Tiếng Anh T.
- **Tiến độ chương trình 5A**: 59/173 bài = 34% (Toán 25/75, Tiếng Việt 22/66, Mĩ thuật 12/32). Giáo án mẫu: **Toán 5 · Bài 26 Hình thang. Diện tích hình thang** (tuần ước lượng 13, `02-data/curriculum-toan-5.json`); Tiếng Việt tuần 13: Bài 23 "Giới thiệu sách Dế Mèn phiêu lưu kí", Bài 24 "Tinh thần học tập của nhà Phi-lít".
- Tên dùng trong modal minh hoạ: Trương Bảo Long (thêm em thứ 36), Bùi Gia Bảo (chuyển đi / xoá) — chưa xảy ra trong dữ liệu chính.

## 3. Quyết định thiết kế đáng chú ý

- **Che kết quả khi chiếu** là một trạng thái toàn app: công tắc ở topbar mọi trang (spec US-00 đặt ở thanh trên), có thêm bản sao trong thanh công cụ danh sách HS; đồng bộ và nhớ sau khi tải lại. Khi bật có băng tím nhắc "Đang che…" kèm nút "Tắt che".
- **Không tô đỏ học sinh**: đỏ (`danger`) chỉ còn cho Xoá và lỗi hệ thống. Vắng không phép = cam viền đậm + chữ "K · Không phép".
- **Điểm danh**: lưới 7×5 vừa khít 35 em, ô cao 88px, tên gọi 16px đậm; mỗi trạng thái có chữ/ký hiệu, không chỉ dựa vào màu. Thanh tóm tắt + Lưu bám đáy (thay chỗ thanh tab trên điện thoại).
- **Chuyển đi trước, Xoá sau**: menu dòng và menu hồ sơ đặt "Chuyển đi…" trước, "Xoá (chỉ khi nhập nhầm)" tách dưới đường kẻ kèm gợi ý; modal Xoá có nút "Chuyển đi thay vì xoá", focus mặc định ở Huỷ. Nút xác nhận chuyển đi là primary (không phải danger) vì không mất dữ liệu.
- **Không có thứ hạng/so sánh**: không "Điểm TB", không sắp theo điểm (chỉ STT / tên / tổ), không đếm nhận xét; biểu đồ trong hồ sơ chỉ so em với chính em.

## 4. Tương phản các cặp màu mới (WCAG 2.1, tính theo độ chói tương đối)

Cặp đã có trong `03-design.md` §2.1 không nhắc lại. Cặp mới hoặc dùng ở vai trò mới:

| Chữ / nền | Tỉ lệ | Dùng cho | Kết quả |
|---|---|---|---|
| `#17703a` success-700 / `#ffffff` | 6.15 | dấu ✓ ô điểm danh | Đạt |
| `#44546f` ink-600 / `#eff5f1` surface-muted | 6.93 | trạng thái "Đã chuyển đi", tag trung tính | Đạt |
| `#34476a` ink-700 / `#fff0dc` warning-50 | 8.31 | STT/họ trong ô Không phép | Đạt |
| `#34476a` ink-700 / `#dbeaff` sky-200 | 7.64 | STT/họ trong ô Có phép | Đạt |
| `#5b6b84` ink-500 / `#dbeaff` sky-200 | **4.44** | — | **Không đạt** → dùng ink-700 trong ô có màu |
| `#5b6b84` ink-500 / `#ede7ff` violet-50 | 4.50 | — | Sát ngưỡng → dùng ink-700 |
| `#5b6b84` ink-500 / `#f5faf6` surface-alt | 5.12 | chữ mờ ở dòng chẵn bảng | Đạt |
| `#5b6b84` ink-500 / nền sidebar (~`#fafdfb`) | ≈ 5.3 | dòng tiếng Anh ở nav | Đạt |
| `#186a3b` brand-700 / `#eff5f1` surface-muted | 6.01 | link trong vùng xám | Đạt |
| `#0f1b33` ink-900 / `#b9e48c` leaf-200 | 11.9 | phần khớp tìm kiếm (`mark`) | Đạt |
| `#a85a05` warning-700 / `#ffffff` | 5.08 | viền/nhãn Không phép trên trắng | Đạt |
| `#0752c4` sky-700 / `#ffffff` | 6.97 | — | Đạt |
| Viền công tắc `#7f90aa` / `#ffffff` | 3.24 | công tắc tắt (thành phần UI ≥ 3:1) | Đạt |
| **(app M1)** ink-600 × opacity .7 / trắng ≈ `#7c879a` | **≈ 3.6** | dòng tiếng Anh ở nav trong `sidebar.tsx` (`text-caption opacity-70`) | **Không đạt** chữ 12px → mockup dùng ink-500 đặc. Báo web-developer |

## 5. Điểm lệch so với `03-design.md` (cần người dùng duyệt)

| # | 03-design.md | Mockup | Lý do |
|---|---|---|---|
| E1 | §3.15, US-07: 3 trạng thái điểm danh | Thêm **Muộn** (M): Có mặt → Có phép → Không phép → Muộn; Muộn tính là có mặt | Yêu cầu đợt này. Spec US-07 cần bổ sung nếu duyệt |
| E2 | §3.6/§3.15: Có phép = cam (warning), Không phép = đỏ (danger) | Có phép = **xanh trời** (sky), Không phép = **cam viền đậm**, Muộn = tím | Không tô đỏ học sinh (QĐ 16, US-00 "không gây áp lực"); vẫn tách được 4 trạng thái nhờ chữ |
| E3 | §3.6: tag "cần hỗ trợ" và mức C dùng cam | Tag cần hỗ trợ = **tím trung tính**; mức C = **xám trung tính** | US-00: dùng màu trung tính cho mức chưa hoàn thành. Cam chỉ còn cho việc của GV (cờ Cần quan tâm, vượt sĩ số) |
| E4 | §7.5: lưới 6×6 (36 em) | **7×5** (35 em), ô 88px | Sĩ số 35 (QĐ 14); vừa khít không cần cuộn ở 1280×800 và iPad ngang |
| E5 | §3.15: ô có avatar 32 + nút ⋯ trong ô | Bỏ avatar, tên 16px; lý do vắng mở bằng nhấn giữ/chuột phải | Ô dễ đọc hơn trên máy tính bảng; tránh nút lồng trong nút (lỗi a11y) |
| E6 | §7.3/L18, spec US-04: cột Đi học (số buổi vắng), Kết quả gần nhất, Bài tập, Trạng thái (Ổn định/Cần quan tâm) | Cột **Điểm danh tuần** (5 ô T2–T6), **Ghi chú/tag** (gồm cờ Cần quan tâm), **Trạng thái học tập** (Đang học / Chuyển đến / Đã chuyển đi). Bỏ "Kết quả gần nhất" và "Bài tập" | Theo yêu cầu đợt này; kết quả không nằm trên bảng hay bị chiếu (QĐ 16), xem trong Hồ sơ/Sổ theo dõi. **Lệch với spec US-04** → cần người dùng chọn |
| E7 | §7.3: `/lop` và `/lop/[maLop]` dùng chung một bố cục | 2 mockup: `lop-hoc.html` (thẻ + xem nhanh 5 em, giữ dáng wireframe gốc) và `danh-sach-hs.html` (bảng đầy đủ) | Sitemap tách 2 đường dẫn; bảng 35 dòng quá dài khi đặt dưới thẻ lớp |
| E8 | §7.3: thẻ lớp "36 học sinh · Có mặt 34/36", tiến độ 72% | "Sĩ số đang học 35/35", có mặt 33/35, tiến độ 34% + chi tiết theo môn; lớp dạy môn hiện "—" + lý do; **5B 36/35 minh hoạ cảnh báo** | QĐ 14, US-16; số % tính từ dữ liệu SGK thật ở tuần 13 |
| E9 | §3.2: topbar chưa có công tắc che | Thêm công tắc **"Che kết quả"** ở topbar + bản sao trong danh sách HS; che thêm tag, cờ, lý do, ghi chú | US-00; QA N-06 (tên + lý do Cần quan tâm lộ khi chiếu) |
| E10 | §3.1: mục nav chưa làm có chip "Sắp có"; dòng EN opacity .7 | Mockup hiện **trạng thái đích** (không chip "Sắp có"); dòng EN màu ink-500 đặc | Mockup để duyệt giao diện cuối; opacity .7 chỉ đạt ≈ 3.6:1 |
| E11 | §7.4: [Nhắn phụ huynh ▾], "Xem tất cả (12)", "Một câu ngắn mỗi tuần là đủ", biểu đồ Tiến bộ 2 tab | Hai nút **Gọi / Zalo** trong thẻ Phụ huynh; **không đếm** nhận xét; rỗng chỉ ghi "Chưa có nhận xét nào."; **Điểm danh theo tháng** (lịch tháng + thanh từng tháng của riêng em); kết quả ở 4 thẻ "Kết quả gần nhất"; thẻ **Trạng thái học tập** + "Chuyển đi…" ở cột phải; nút **In** và **Xuất PDF** | QĐ 16 (D7), QĐ 18; yêu cầu đợt này (điểm danh theo tháng, Gọi/Zalo, In/Xuất) |
| E12 | §7.4: mã HS 5A-014, sinh 12/05/2015; SĐT che 4 số giữa "09xx xxx 214" | 5A-001, 01/01/2015 (theo seed); SĐT giả "0123 ••• 137" | Khớp dữ liệu app đang chạy |
| E13 | §3.2: tìm kiếm chỉ có dropdown | Thêm **trang kết quả** đầy đủ (Enter) chia nhóm Học sinh / Giáo án / Học liệu, nhóm rỗng vẫn hiện; "Tên gần giống" | Yêu cầu đợt này; nhiều kết quả hơn 8 dòng cần chỗ xem |
| E14 | §7.3 modal Thêm HS: không có "Chuyển đến"; Xoá xoá luôn hồ sơ | Thêm lựa chọn **Vào lớp: Từ đầu năm / Chuyển đến** + ngày + trường cũ; modal **Chuyển trường** riêng; Xoá ghi "chỉ khi nhập nhầm" + nút "Chuyển đi thay vì xoá"; cảnh báo 36/35 dạng hộp thoại không chặn | QĐ 18, US-16, US-17 (D9, D10) |
| E15 | §2.2: font tự host bằng `next/font` | Mockup nạp Google Fonts qua CDN | Chỉ để xem mockup; app giữ tự host |
| E16 | Dữ liệu seed | Bổ sung cho mockup: Phùng Gia Khang (đã chuyển đi), Đặng Phương Nhi (chuyển đến), Lâm Tuấn Kiệt muộn hôm nay, Huỳnh Bảo Châu P 01/12, Minh Khang P 15/10 + muộn 19/11 | Để minh hoạ đủ trạng thái; đề xuất web-developer thêm vào seed ở M2 (Muộn chỉ khi E1 được duyệt) |

## 6. Placeholder hình trong mockup

| # | Ở đâu | Hiện tại | Cần thay |
|---|---|---|---|
| P5 | Logo sidebar, mục lục | Cắt bằng CSS từ `design/brand/sprout-logo.png` (232×123) | SVG / PNG ≥ 1024px nền trong |
| P5c | Biểu tượng mầm (rail, topbar điện thoại) | Cắt từ PNG trên | `sprout-mam.svg` |
| P6 | Avatar HS (28/32/40/96) | Chữ cái đầu tên gọi trên nền avatar-1…6 (đây là thiết kế chốt, không dùng ảnh thật của trẻ) | Không cần thay |
| P7 | Avatar GV "LA" | Chữ cái đầu | Ảnh GV tự tải (tuỳ chọn) |
| P13 | Trạng thái rỗng (lop-hoc "Chưa có lớp", thanh-phan) | Khung `.ph` 240×180 | `p13-trong.png` |
| P8, P12 | Chỉ trong `thanh-phan.html` | Khung `.ph` | Ảnh xem trước slide, minh hoạ Mẹo |

Không dùng ảnh có thương hiệu/giấy phép chưa rõ. Nút "Zalo" chỉ dùng icon Lucide `message-circle` + chữ, **không dùng logo Zalo** (nhãn hiệu của bên thứ ba).

## 7. Việc cho bên khác (không làm trong đợt này)

- **web-developer**: dòng tiếng Anh ở nav (`sidebar.tsx`, `text-caption opacity-70`) chỉ ≈ 3.6:1 → dùng `text-ink-500` (hoặc `text-brand-700` khi đang chọn). Nếu duyệt E1/E16: thêm trạng thái Muộn vào kiểu `AttendanceMark` và seed.
- **product-planner**: nếu duyệt E1 thì bổ sung "Muộn" vào US-07; nếu duyệt E6 thì sửa cột bảng ở US-04.
- **ui-ux-designer (lần sau)**: cập nhật `03-design.md` một lần theo các điểm lệch được duyệt (cùng D6–D14).

---

# Đợt 2/2 (2026-12-02, sửa tiếp 2026-12-23)

Yêu cầu bổ sung của người dùng: giao diện **chuyên nghiệp hơn, thân thiện, dễ dùng** cho GV tiểu học. Nguyên tắc áp dụng: mỗi trang một việc chính với nút xanh lá lớn nhất; nhãn tiếng Việt rõ nghĩa; có trạng thái rỗng kèm gợi ý bước kế; vùng chạm ≥ 44px; chữ nội dung ≥ 15px; có bản 390px; không xếp hạng, không đỏ cho học sinh.

## 8. File đợt 2

| File | Nội dung | M |
|---|---|---|
| `giao-an.html` | Danh sách theo tuần 13/12, gợi ý soạn trước tuần 14 từ SGK, tiến độ 34% (59/173), modal Môn → Tuần → Bài; tải/rỗng/lỗi | M3 |
| `giao-an-soan.html` | Soạn Toán Bài 26 (tr. 98–104): bài SGK, I–IV, hoạt động có phút, bộ đếm /35, học liệu gợi ý, gắn lịch; Yêu cầu cần đạt trống (Toán) hoặc điền sẵn (Mĩ thuật) | M3 |
| `giao-an-in.html` | Bản in A4 kế hoạch bài dạy (in thật bằng Ctrl+P) | M3 |
| `nhap-danh-sach.html` | Nhập 4 bước (file, ghép cột, xem trước & sửa lỗi, xong) + tab Xuất; cảnh báo 36/35; mặc định không nhập CCCD/mã định danh | M4 |
| `bao-cao-hs.html` | Báo cáo một HS A4 (Minh Khang) | M4 |
| `so-chu-nhiem.html` | Xem trước & in (7 mục bật/tắt, bìa, A4) + tab Ghi chép công tác CN | M4 |
| `bao-cao.html` | Lối vào các bản in/xuất | M4 |
| `so-diem.html` | Sổ theo dõi: 4 tab, 4 kỳ, T/H/C + điểm KTĐK, đề Sở, Miễn, HTCT cuối năm, thống kê số lượng, xuất CSV, nhập từng em trên điện thoại | M5 |
| `lich-day.html` | Lưới tuần 13, 5 ngày × 7 tiết, tiết đã qua không dùng opacity, sửa tiết, xem theo ngày trên điện thoại | M6 |
| `hoc-lieu.html` | Lưới 8 học liệu (ảnh xem trước placeholder P8–P10), lọc, modal dán link/tải file | M7 |
| `bai-tap.html` | Cần chấm / Đã giao / Đã chấm, Chấm nhanh bằng mức + nhận xét (không điểm số), Tạo bài tập | M7 |
| ~~`ban-giao.html`~~ (đã gỡ file) | [Đã bỏ 2026-12-25] 35 phiếu, thống kê 33/1/1, hạn bàn giao (chưa đặt / ví dụ 15/07/2027), in cả lớp | M8 |
| ~~`ban-giao-phieu.html`~~ (đã gỡ file) | [Đã bỏ 2026-12-25] Phiếu Minh Khang: Toán, TV, Tiếng Anh, PC–NL nổi trội, HTCT chỉ đọc, bản in | M8 |
| `cai-dat.html` | 8 nhóm: dữ liệu, hồ sơ GV, năm học, quy định (sĩ số, đề chung, hạn bàn giao), mục Sổ CN, đánh giá, giao diện, giới thiệu | M1+ |
| `phu-huynh.html` | Trang "Sắp có" | — |

`sprout.css` chỉ **thêm** mục 9 cuối file (9.1–9.12); không đổi class đợt 1. Trong `<body class="print-page">` bản in chỉ giữ `.paper-stack`/`.print-keep`.

## 4b. Tương phản các cặp mới đợt 2 (WCAG 2.1, tính theo độ chói)

| Chữ / nền | Tỉ lệ | Dùng cho | Kết quả |
|---|---|---|---|
| `#ffffff` / `#34476a` ink-700 | 9.31 | nút mức C đang chọn | Đạt |
| `#34476a` / `#ffffff` | 9.31 | chip "Chưa soạn" | Đạt |
| `#34476a` / `#eff5f1` | 8.42 | tiết đã qua (lớp/ghi chú), "Miễn", trạng thái khớp | Đạt |
| `#0f1b33` / `#eff5f1` | ≈ 15.6 | tên môn + tên bài ở tiết đã qua (thay cho opacity) | Đạt |
| `#17703a` / `#ffffff` | 6.15 | mức T đang chọn, dấu ✓ | Đạt |
| `#0752c4` / `#ffffff` | 6.97 | mức H đang chọn | Đạt |
| `#0f6b62` / `#dff5f3` | 5.61 | nhãn "Đề Sở", dòng "Mới" | Đạt |
| `#a85a05` / `#fff0dc` | 4.54 | tiết Sinh hoạt, "Chưa gắn", dòng lỗi dữ liệu | Đạt (chữ ≥ 13px đậm) |
| Thanh đếm `#1b7a3a` / `#0a6cff` / `#7f90aa` vs trắng | 5.39 / 4.56 / 3.24 | thanh thống kê T/H/C (thành phần UI ≥ 3:1; số lượng luôn ghi chữ bên cạnh) | Đạt |

## 9. Điểm lệch đợt 2 (cần người dùng duyệt)

| # | Thiết kế / spec | Mockup | Lý do |
|---|---|---|---|
| E17 | 03-design §2.2 / L9: bảng và danh sách 14px | **15px** cho bảng, nút, chip lọc, tab, hộp thông báo (CSS 9.11); chú thích phụ 12–13px giữ | Yêu cầu "dễ đọc" cho GV. Cần web-developer nâng token cỡ chữ bảng nếu duyệt |
| E18 | §8.2 cấu trúc bài: Mục tiêu, Chuẩn bị, Khởi động, Khám phá, Luyện tập, Vận dụng, Đánh giá | Khung **I Yêu cầu cần đạt · II Đồ dùng · III Hoạt động (có phút) · IV Điều chỉnh sau bài dạy**; thêm ô "Tiết của bài"; ẩn cột cấu trúc < 1280 | Khung kế hoạch bài dạy tiểu học phổ biến (CV 2345, **chưa đối chiếu**) và để giáo án in ra gọn. Nếu trường có mẫu riêng thì thay |
| E19 | US-04: nhập file không nói cột nào | Mặc định **không nhập** mã định danh/CCCD, dân tộc; chỉ điền ô trống, không ghi đè, không xoá; hoàn tác 10 phút | Tối thiểu hoá dữ liệu cá nhân (spec mục 6) |
| E20 | US-18: bật/tắt mục "trong Cài đặt" | Bật/tắt ngay trên trang xem trước **và** lưu mặc định ở Cài đặt; thêm chọn che SĐT khi in | Dễ dùng hơn: thấy kết quả ngay |
| E21 | §8.0: chế độ Xem/Nhập tách, chế độ "Cả năm", thẻ phân bố điểm "9–10: 12 · 7–8: 15…" | Sổ luôn ở chế độ nhập (nút T/H/C 44px); **bỏ phân bố điểm**, thống kê chỉ số lượng theo mức; chưa vẽ chế độ "Cả năm" (xem từng em ở Hồ sơ); điện thoại nhập từng em | Đơn giản việc chính; US-00 cấm phân bố điểm. Cần chốt có làm "Cả năm" không |
| E22 | §8.1: ô tiết "mờ" khi đã qua (M-03) | Tiết đã qua = nền xám đặc + chữ ink-900/ink-700 + chữ "Đã qua"; thêm "Đang diễn ra" | Sửa lỗi tương phản M-03 |
| E23 | US-11: bài tập chỉ đánh dấu đã giao / đã chấm | Thêm màn **Chấm nhanh**: mức Tốt/Đạt/Luyện thêm + nhận xét + "Chưa nộp", không điểm số | Yêu cầu đợt này. Spec cần bổ sung nếu duyệt; mức này không vào học bạ |
| E24 | §8.3: chip Video riêng | Gộp "Link / Video"; modal có cảnh báo file > 5 MB | Ít chip hơn |
| E25 | US-21: điền sẵn mức + điểm **cuối năm** | Khi chưa có cuối năm, điền sẵn từ kết quả **mới nhất** (Giữa HK1) kèm thông báo; trạng thái phiếu do GV chọn tay | Hôm nay là tháng 12 nên chưa có cuối năm |
| E26 | US-16: ô sĩ số 1–60 | Ô sĩ số **1–35** theo `school-rules.ts`; thêm nhóm "Quy định nhà trường" và "Mục Sổ chủ nhiệm" vào Cài đặt | Khớp code đã chốt ở vòng sửa M1 |
| E27 | Sitemap không có trang Báo cáo; mục Phụ huynh | `bao-cao.html` là trang lối vào các bản in; `phu-huynh.html` là "Sắp có" | Sidebar đã có 2 mục này |
| E28 | Mockup đợt 1 | (Đã thay bằng E29–E34: bốn trang đợt 1 đã dựng lại) | Người dùng duyệt "dựng lại bốn trang đợt 1 cho dễ nhìn hơn" |
| E29 | `danh-sach-hs` | Từ 6 cột còn **4 cột** (STT, Họ tên, Điểm danh tuần 13, Thao tác). Bỏ cột tag, ghi chú, trạng thái học tập (chuyển sang Hồ sơ). Cờ "Cần quan tâm" là dấu nhỏ cạnh tên. Thêm ô tìm tên | Ít cột, dễ quét; sửa E6 của wireframe gốc |
| E30 | `danh-sach-hs` | Thao tác mỗi hàng: nút "Hồ sơ" + menu "…" (Mở hồ sơ, Sửa, Gắn cờ, Chuyển đi, Xoá khi nhập nhầm). "Nhập từ file / Xuất / Sổ chủ nhiệm" gom vào menu "Thêm ▾". Nút chính duy nhất: "Điểm danh hôm nay" | Một nút chính mỗi trang |
| E31 | `diem-danh` | Bỏ lưới 7×5 chạm để xoay vòng 4 trạng thái; thay bằng **mỗi em một hàng** với 3 nút Có mặt / Vắng / Muộn, Vắng hiện thêm Có phép / Không phép và ô lý do (không bắt buộc, bị che). Đổi E4/E5. Đánh đổi: 35 hàng phải cuộn (không thấy hết 1 màn hình) | Nút rõ chữ, ít bấm nhầm hơn thẻ xoay vòng; GV chỉ cần "Cả lớp có mặt" rồi sửa vài em |
| E32 | `diem-danh` | Thêm nút "Cả lớp có mặt" (có Hoàn tác); nút chính duy nhất là "Lưu điểm danh" | Theo yêu cầu |
| E33 | `ho-so-hs` | Bỏ cột phải 300px, đổi thành 5 thẻ: Thông tin chung (kèm thẻ ghi nhận), Phụ huynh, Điểm danh (theo tháng, dạng thanh, bỏ lịch ô), Ghi chú, Kết quả. Nút chính: "Thêm nhận xét"; In và menu "…" là nút phụ. Nút Zalo dùng icon tin nhắn chung, không dùng logo Zalo | Mỗi lúc một nhóm thông tin |
| E34 | `lop-hoc` | Thẻ lớp chỉ còn 2 con số lớn + tiến độ + 1–2 nút; bỏ bảng 5 em dưới thẻ (đã có `danh-sach-hs`). Nút chính: "Điểm danh lớp 5A"; "Thêm lớp" là nút phụ (chính chỉ khi chưa có lớp) | Bỏ lặp nội dung |
| E35 | `danh-sach-hs-modal` | Không đổi (các hộp thoại đã gọn và vẫn khớp trang mới) | Tránh sửa không cần |

## 10. Câu hỏi cần người dùng quyết định

1. **Mẫu giáo án** (E18): trường/Phòng có mẫu riêng không? Nếu có xin ảnh/file để thay khung I–IV.
2. **Mẫu Sổ chủ nhiệm và phiếu bàn giao** (câu hỏi mở 7): dùng mẫu đề xuất hay gửi mẫu của trường/Sở?
3. **Duyệt E29–E34** (bốn trang đợt 1 đã dựng lại). Đặc biệt E31: điểm danh dạng hàng thay lưới 7×5, phải cuộn nhưng nút rõ hơn — chọn cách nào? Chưa kiểm tra bằng mắt; cần chụp ở 1280 và 390 để rà.
4. **Chế độ "Cả năm" của Sổ theo dõi** (E21): cần hay bỏ?
5. **Chấm nhanh bài tập** (E23): giữ 3 mức hay chỉ nhận xét?
6. **Hạn bàn giao** và **môn dùng đề chung của Sở**: cô nhập khi có thông báo; mockup chỉ minh hoạ (15/07/2027; Toán, Tiếng Việt).
7. **Kỳ Cuối HK1 (tháng 1/2027)** có tới gần: nếu muốn dùng Sổ theo dõi ngay thì cần đổi thứ tự M4 ↔ M5 (QĐ 21 đã chốt giữ nguyên).

## 11. Placeholder hình đợt 2

| # | Ở đâu | Cần thay |
|---|---|---|
| P8, P9, P10 | `hoc-lieu.html`, `giao-an-soan.html` (ảnh xem trước slide/phiếu/trò chơi 320×180) | Biểu tượng theo loại hoặc ảnh GV tải lên |
| P13 | Trạng thái rỗng ở giáo án, lịch, học liệu, bài tập, bàn giao, ghi chép, phụ huynh (240×180) | `p13-trong.png` |
| Tên trường/phòng | Đầu các bản in | Do GV nhập ở Cài đặt (đang để `[Tên trường]`) |

Dữ liệu minh hoạ (tên học liệu, bài tập, hoạt động dạy học, ghi chép chủ nhiệm) là **ví dụ tự soạn**, không chép từ SGK. Chưa có ảnh/biểu tượng có thương hiệu bên thứ ba.

## 12. Còn thiếu/chưa kiểm tra

- Chưa mở bằng trình duyệt thật: chưa kiểm tra bằng mắt ở 1280/768/390 và chưa chạy kiểm tra tương phản tự động. Cần người dùng hoặc qa-reviewer mở thử, nhất là in A4 (`Ctrl+P`) của `giao-an-in`, `bao-cao-hs`, `so-chu-nhiem`, `ban-giao-phieu`.
- Các bảng 35 dòng chỉ vẽ 8–10 dòng đầu, có dòng "… còn lại" (đã ghi chú).
