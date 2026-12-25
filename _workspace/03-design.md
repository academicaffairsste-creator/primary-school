# 03 · Design — "Sprout" (quản lý lớp cho giáo viên chủ nhiệm lớp 5)

> **2026-12-25: đã bỏ màn "Bàn giao lên lớp 6" (danh sách phiếu, phiếu một HS, hạn bàn giao trong Cài đặt, thẻ ở Báo cáo, nhắc ở Trang chủ) theo yêu cầu GV.** Mockup `ban-giao*.html` đã gỡ.

Ngày: 2026-12-02 · Người viết: ui-ux-designer · Trạng thái: bản v1.1 (đã đổi thương hiệu sang Sprout). Người dùng **đã duyệt** mục 11 ngày 2026-12-02 (spec QĐ 12). *[PM 2026-12-02: chưa cập nhật theo spec QĐ 14–19 — xem `00-status.md`]*

Đầu vào:

- `_workspace/01-spec.md` (quyết định 1–12, sitemap, mục 9.2, mục 10)
- `_workspace/00-wireframe-template.html` (wireframe + mockup gốc của người dùng, tên cũ "Lớp Vui")
- `_workspace/02-curriculum-map.md`
- logo `design/brand/sprout-logo.png`
- ảnh `design/wireframe/template - 1.jpg`, `design/landing-page/morning.jpg`, `design/landing-page/afternoon.jpg`

Nguyên tắc chung:

- **Tên app: Sprout** (quyết định 11). Slogan **đã chốt: "Grow every lesson"** (spec QĐ 12), thay cho "Dạy · Kết nối · Theo dõi" của mockup.
- **Bám sát bố cục mockup gốc**: sidebar trắng 220px, nền gradient nhạt, thẻ trắng bo tròn lớn, nút pill, font thân Be Vietnam Pro, nhãn song ngữ nhẹ ("Lịch dạy hôm nay · Today").
- **Màu thương hiệu đổi từ xanh dương sang xanh lá của logo Sprout.** Xanh dương của mockup chuyển thành màu phụ `sky` (cảnh ban ngày/đại dương, mức "Hoàn thành", môn Toán, thông tin). Mọi chỗ khác mockup đều ghi ở mục 11.
- Người dùng là **giáo viên (người lớn)**: mật độ thông tin kiểu app làm việc, chữ thân 14–16px. Phong cách "vui" nằm ở màu pastel, linh vật, bo góc, lời chào, câu chữ nhẹ nhàng. Không nằm ở cỡ chữ to.
- **Dùng tốt trên laptop và máy tính bảng.** Mọi vùng bấm ≥ 44×44px. Điện thoại vẫn dùng được, nhất là để điểm danh.
- Mỗi màn hình có một việc chính. Menu chỉ có một tầng.
- Không quảng cáo, không dark pattern, không gửi dữ liệu đi đâu. Số điện thoại phụ huynh mặc định được che (giáo viên hay chiếu màn hình lên lớp).
- **Làm cho lớp 5 trước** (quyết định 8). Dữ liệu mẫu là lớp 5A, 36 học sinh hư cấu. Lớp khối khác vẫn tạo được nhưng chưa có dữ liệu chương trình.

---

## 1. Nguồn của token

### 1.1 Logo Sprout (`design/brand/sprout-logo.png`)

| Thuộc tính | Giá trị đo/nhận xét | Dùng làm |
|---|---|---|
| Hình | Mầm cây 2 lá + rễ, bên phải là chữ "Sprout" đậm, nét tròn (kiểu chữ tròn, tương tự Nunito Black) | lockup ngang (sidebar, đăng nhập), biểu tượng mầm (rail, favicon) |
| Xanh đậm (chữ, thân, rễ) | ≈ `#115229` | `brand-800` (logo, link trên kính ban ngày, chữ trên nút lá non) |
| Xanh lá (lá trái) | ≈ `#2A9A5A` | `brand-500`: **chỉ** trang trí, icon, chữ lớn (3.58:1 với trắng, không đủ cho chữ thường) |
| Xanh non (lá phải) | ≈ `#A3D96B` | `leaf-300`: nhấn ban đêm, nút chính ban đêm. **Không bao giờ dùng làm chữ trên nền trắng** (1.65:1) |
| Kích thước file | **232×123 px PNG**, có khoảng trắng quanh. Phần lockup thực tế khoảng 203×55 px (tỉ lệ ≈ 3.7:1) | **Quá nhỏ**: hiển thị ở cao 36px trên màn retina cần ≥ 266px chiều ngang → sẽ mờ. **Cần bản SVG** (hoặc PNG ≥ 1024px, nền trong) gồm: lockup màu, lockup đảo màu (chữ trắng) cho nền tối, và biểu tượng mầm riêng (vuông) |

### 1.2 Wireframe gốc (`00-wireframe-template.html`): giữ bố cục, đổi màu thương hiệu

| Thuộc tính | Giá trị trong mockup | Dùng làm (sau khi đổi sang Sprout) |
|---|---|---|
| Font | `'Be Vietnam Pro'` 400–800 | `--font-sans` (chữ thân). Tiêu đề thêm Nunito (2.2) |
| Màu chính | `#0a6cff`, hover `#0752c4` | **Không còn là màu thương hiệu.** Chuyển thành `sky-600` / `sky-700` |
| Chữ chính | `#0f1b33`. Phụ: `#34476a`, `#44546f`, `#5b6b84`. Placeholder: `#7a8aa3`, `#8a97ab` | thang `ink` (giữ, placeholder làm đậm hơn) |
| Nền app | `linear-gradient(160deg,#eaf4ff,#f6faff)` | đổi sang tông xanh lá rất nhạt `#eef8f0 → #f7fbf8` |
| Sidebar | `rgba(255,255,255,.7)`, viền phải `#dbe7f6` | giữ trắng, viền `line-100` tông lá |
| Mục nav đang chọn | nền `#dbeaff`, chữ `#0a6cff`, bo 14px | nền `brand-200`, chữ `brand-700` |
| Viền ô/chip, nền nút phụ, chip chưa chọn, dòng chẵn, ô trống | `#d5e3f5`, `#e7f1ff`, `#f1f5fb`, `#f6f9fe`, `#f4f8fe` | cùng vai trò, đổi sang tông lá trung tính (2.1) |
| Thẻ tint | xanh `#dbeaff`, lá `#e3f8e8`, cam `#fff0dc`, tím `#ede7ff`, đỏ `#ffe3e3` | giữ nguyên (xanh dương thành `sky-200`) |
| Chữ trên tint | lá `#1b7a3a`/`#17703a`, cam `#b45f06`/`#a85a05`, tím `#5b3fd0`/`#4b2fb8`, đỏ `#a52a2a` | semantic (giữ) |
| Banner chào | `linear-gradient(120deg,#bfe0ff,#dff0ff)`, cao 190, bo 24 | giữ làm **banner ban ngày** (trời/biển, hợp linh vật rùa biển). Nút và tên GV đổi sang xanh lá |
| Thẻ trò chơi | `linear-gradient(140deg,#dcd3ff,#c6dcff)` | giữ |
| Placeholder ảnh | viền `2px dashed #7aa6e6`, nền `rgba(255,255,255,.5)` | viền `brand-400` |
| Avatar | `#ffd7a8 #bfe6c8 #d5cdfa #bcdcff #ffc9c9 #f6e3a1` | giữ |
| Bo góc | 28, 24, 22/20, 18, 14, 12–13, 10, 999 | giữ (thang radius) |
| Bóng | `0 20px 50px rgba(30,70,140,.18)` | giữ độ lớn, đổi sắc bóng sang xanh lá đậm `rgba(17,82,41,…)` |
| Kích thước | sidebar 220, padding 24/28, khoảng cách 16–18, cột phải 250, ô tìm kiếm 380×44 | giữ |

---

## 2. Design system

### 2.1 Màu sắc

#### Bảng màu

**Thương hiệu Sprout (xanh lá), thang `brand` 50–900, dựng từ 3 màu logo:**

| Token | Hex | Vai trò |
|---|---|---|
| `brand-50` | `#f3faf4` | cuối gradient nền app |
| `brand-100` | `#e6f5e9` | đầu gradient nền app (`#eef8f0` là điểm giữa), hover nhẹ |
| `brand-150` | `#dcf0e1` | nền nút phụ (soft), thẻ "Mẹo hôm nay", hộp thông tin trong Cài đặt |
| `brand-200` | `#cdebd5` | mục nav đang chọn, mục đang xem trong mục lục |
| `brand-300` | `#a8dbb7` | viền chip đang chọn, hover trên nền tint |
| `brand-400` | `#8cc9a0` | viền nét đứt placeholder (chỉ trang trí) |
| `brand-500` | `#2a9a5a` | **lá trái logo**: icon, minh hoạ, chữ ≥ 24px. Không dùng cho chữ thường |
| `brand-600` | `#1f7d47` | **màu chính cho nền**: nút chính, thanh tiến độ, vòng điểm danh, focus ring, thanh tab nổi |
| `brand-700` | `#186a3b` | **chữ/icon xanh lá nhỏ** trên trắng hoặc tint, link, hover nút chính, tên GV trong banner ngày |
| `brand-800` | `#115229` | **xanh đậm logo**: chữ logo, link trên kính ban ngày, chữ trên nút lá non |
| `brand-900` | `#0b3a1c` | nhấn mạnh (hiếm dùng) |
| `leaf-100` | `#eef8e2` | nền nhạt ánh vàng chanh (tag "Mới", điểm nhấn vui) |
| `leaf-200` | `#b9e48c` | link/chữ nhấn **nhỏ** trên nền tối (kính ban đêm) |
| `leaf-300` | `#a3d96b` | **lá phải logo**: nút chính ban đêm, chữ lớn ban đêm, ánh sáng đom đóm. Cấm dùng làm chữ trên nền sáng |

**Xanh dương (màu phụ `sky`, lấy lại từ mockup gốc):**

| Token | Hex | Vai trò |
|---|---|---|
| `sky-50` / `sky-100` | `#f6faff` / `#eaf4ff` | nền cảnh ban ngày |
| `sky-200` | `#dbeaff` | mức "H" (Hoàn thành), thẻ thống kê "Học sinh", môn Toán trong lịch, toast thông tin |
| `sky-300` | `#bfe0ff` | gradient banner ban ngày (trời/biển) |
| `sky-600` | `#0a6cff` | điểm nhấn trong cảnh đại dương (không dùng cho nút) |
| `sky-700` | `#0752c4` | chữ trên `sky-200` (mức H, Toán) |
| `sky-800` | `#063f9a` | dự phòng |

**Trung tính và ngữ nghĩa:**

| Token | Hex | Vai trò |
|---|---|---|
| `ink-900` | `#0f1b33` | chữ chính, tiêu đề |
| `ink-700` | `#34476a` | chữ phụ trên thẻ tint, mô tả |
| `ink-650` | `#2a3a58` | chữ phụ trên thẻ kính ban ngày |
| `ink-600` | `#44546f` | mục nav chưa chọn, icon |
| `ink-500` | `#5b6b84` | chữ mờ (caption, nhãn cột, ngày) |
| `ink-400` | `#64748b` | placeholder trong ô nhập (thay `#7a8aa3`/`#8a97ab`) |
| `ink-300` | `#7f90aa` | viền ô nhập, checkbox, radio (cần 3:1) |
| `line-200` | `#d3e5d9` | viền thẻ, chip, ô tìm kiếm (trang trí). Mockup: `#d5e3f5` |
| `line-100` | `#deede3` | viền sidebar, đường kẻ. Mockup: `#dbe7f6` |
| `track` | `#e2f0e6` | nền thanh tiến độ, phần còn lại của vòng điểm danh |
| `surface` | `#ffffff` | thẻ, bảng |
| `surface-alt` | `#f5faf6` | dòng chẵn trong bảng |
| `surface-muted` | `#eff5f1` | chip chưa chọn, nút xám, trạng thái "Sắp có" |
| `surface-sunken` | `#f2f8f4` | ô trống trong lịch, khối "Yêu cầu cần đạt" |
| `success-50` / `success-600` / `success-700` | `#e3f8e8` / `#1b7a3a` / `#17703a` | Có mặt, mức T, mức Tốt, toast thành công |
| `warning-50` / `warning-700` | `#fff0dc` / `#a85a05` | Vắng có phép, mức C, mức Cần cố gắng, cảnh báo |
| `danger-50` / `danger-700` | `#ffe3e3` / `#a52a2a` | Vắng không phép, xoá, lỗi |
| `violet-50` / `violet-100` / `violet-600` / `violet-700` | `#ede7ff` / `#dcd3ff` / `#5b3fd0` / `#4b2fb8` | thẻ phụ, Tiếng Việt trong lịch, thẻ trò chơi |
| `teal-50` / `teal-700` | `#dff5f3` / `#0f6b62` | Khoa học, Lịch sử và Địa lí, Tin học và Công nghệ (lịch) |
| `pink-50` / `pink-700` | `#fde7f3` / `#9d2a6c` | Nghệ thuật, GD thể chất, Đạo đức (lịch) |
| `night-900` / `night-800` / `night-700` | `#0e2a1f` / `#123d2b` / `#1d5a3c` | giao diện ban đêm (đăng nhập, banner) |
| `mist-200` | `#d7eadf` | chữ phụ trên nền ban đêm |
| `avatar-1…6` | `#ffd7a8 #bfe6c8 #d5cdfa #bcdcff #ffc9c9 #f6e3a1` | nền avatar chữ cái đầu (chữ `ink-900`) |

(Ban đêm dùng chính `leaf-300`/`leaf-200` của logo làm ánh đom đóm, thay cho màu `#86efac` ở bản trước.)

**Quy tắc dùng màu thương hiệu** (quan trọng):

- `brand-600 #1f7d47` dùng cho **nền** (nút, thanh, vòng) và chữ trắng trên nó (5.14:1).
- Mọi **chữ nhỏ xanh lá** (link, mục nav đang chọn, nhãn trên nền tint) dùng `brand-700 #186a3b`. `brand-600` trên nền tint `brand-150/200` không đủ 4.5:1.
- `brand-500 #2a9a5a` (lá logo) chỉ dùng cho icon, minh hoạ, chữ ≥ 24px.
- `leaf-300 #a3d96b` chỉ dùng trên nền tối, hoặc làm nền nút với chữ `brand-800`.
- **Hoàn thành tốt (T)** dùng `success` (xanh lá ngả lục) và **Hoàn thành (H)** dùng `sky` (xanh dương), để hai mức tách bạch, không lẫn với màu thương hiệu.
- Trạng thái và mức đánh giá **không chỉ dựa vào màu**: luôn kèm chữ cái (T/H/C, P/K) hoặc icon.

#### Kiểm tra tương phản (WCAG 2.1 AA: chữ thường ≥ 4.5:1, chữ lớn và thành phần UI ≥ 3:1)

Tính theo công thức độ chói tương đối của WCAG.

| Cặp (chữ / nền) | Tỉ lệ | Kết quả |
|---|---|---|
| **Thương hiệu xanh lá** | | |
| `#ffffff` / `#1f7d47` (nút chính, brand-600) | 5.14 | Đạt AA |
| `#1f7d47` / `#ffffff` | 5.14 | Đạt |
| `#1f7d47` / `#cdebd5` (nếu dùng cho nav đang chọn) | 4.03 | **Không đạt** → dùng `#186a3b` |
| `#186a3b` / `#cdebd5` (nav đang chọn, brand-700 trên brand-200) | 5.19 | Đạt |
| `#186a3b` / `#dcf0e1` (nút phụ) | 5.56 | Đạt |
| `#186a3b` / `#eef8f0` (link trên nền app) | 6.10 | Đạt |
| `#186a3b` / `#ffffff` | 6.64 | Đạt |
| `#ffffff` / `#186a3b` (hover nút chính) | 6.64 | Đạt |
| `#186a3b` / `#bfe0ff` (tên GV trong banner ngày) | 4.84 | Đạt (kể cả chữ thường) |
| `#115229` / `#ffffff` (chữ logo) | 9.28 | Đạt AAA |
| `#2a9a5a` / `#ffffff` (lá logo, brand-500) | 3.58 | Chỉ đạt cho chữ lớn / icon. **Không** dùng cho chữ thường, **không** đặt chữ trắng lên nó |
| `#a3d96b` / `#ffffff` (lá non, leaf-300) | 1.65 | **Không đạt**: cấm dùng làm chữ hay icon trên nền sáng |
| `#115229` / `#a3d96b` (nút chính ban đêm) | 5.61 | Đạt |
| `#a3d96b` / `#123d2b` (chữ nhấn ban đêm) | 7.34 | Đạt |
| `#a3d96b` / `#1d5a3c` (chỗ sáng nhất của banner đêm) | 4.92 | Đạt |
| Fill `#1f7d47` / track `#e2f0e6` (thanh tiến độ) | 4.37 | Đạt 3:1 (thành phần UI) |
| Focus ring `#1f7d47` / `#ffffff` (ban đêm: `#a3d96b` / `#123d2b`) | 5.14 (7.34) | Đạt 3:1 |
| **Xanh dương (sky) và trung tính** | | |
| `#0a6cff` / `#dbeaff` (nav đang chọn trong mockup gốc) | 3.74 | Không đạt (đã bỏ, chỉ để tham chiếu) |
| `#0752c4` / `#dbeaff` (mức H, Toán) | 5.72 | Đạt |
| `#0f1b33` / `#ffffff` | 17.1 | Đạt AAA |
| `#34476a` / `#bfe0ff` (mô tả trong banner ngày) | 6.79 | Đạt |
| `#44546f` / `#ffffff` (nav) | 7.66 | Đạt |
| `#5b6b84` / `#ffffff` | 5.41 | Đạt |
| `#5b6b84` / `#eef8f0` (nền app) | 4.98 | Đạt |
| `#5b6b84` / `#eff5f1` (surface-muted) | 4.90 | Đạt |
| `#7a8aa3` / `#ffffff` (placeholder trong mockup) | 3.51 | **Không đạt** → `#64748b` (4.76) |
| `#64748b` / `#ffffff` | 4.76 | Đạt |
| `#d5e3f5` / `#ffffff` (viền ô nhập trong mockup) | ~1.3 | **Không đạt 3:1** cho viền ô nhập → `#7f90aa` (3.24) |
| `#17703a` / `#e3f8e8` | 5.52 | Đạt |
| `#1b7a3a` / `#e3f8e8` | 4.85 | Đạt |
| `#ffffff` / `#1b7a3a` (nút thành công) | 5.40 | Đạt |
| `#b45f06` / `#fff0dc` (tag cam trong mockup) | 4.09 | **Không đạt** → `#a85a05` |
| `#a85a05` / `#fff0dc` | 4.54 | Đạt (sát ngưỡng, không làm nhạt thêm) |
| `#a52a2a` / `#ffe3e3` | 5.85 | Đạt |
| `#ffffff` / `#a52a2a` (nút xoá) | 7.08 | Đạt |
| `#4b2fb8` / `#ede7ff` | 7.29 | Đạt |
| `#5b3fd0` / `#ffffff` | 6.85 | Đạt |
| `#0f6b62` / `#dff5f3` | 5.61 | Đạt |
| `#9d2a6c` / `#fde7f3` | 6.00 | Đạt |
| `#ffffff` / `#1d5a3c` (banner đêm, chỗ sáng nhất) | 8.14 | Đạt |

Tương phản chữ trên **thẻ kính** ở trang đăng nhập được tính riêng ở mục 2.8.

### 2.2 Chữ (Typography)

Dùng hai font, cả hai lấy từ Google Fonts, giấy phép **SIL Open Font License 1.1**, có subset `vietnamese`:

- **Tiêu đề: Nunito**
  - Font sans nét tròn đầu, bản 800–900 rất gần chữ "Sprout" trong logo (đậm, tròn, thân thiện).
  - Là **variable font** (trục weight 200–1000), chỉ cần nạp một file cho các weight 700/800/900.
  - Dùng cho: lời chào banner, tiêu đề màn hình (h1), số thống kê, chữ "Sprout" trong logo dạng chữ (khi chưa có SVG), tiêu đề thẻ đăng nhập.
- **Chữ thân: Be Vietnam Pro**
  - Font của mockup gốc, thiết kế riêng cho tiếng Việt, dấu rõ ở cỡ nhỏ, hợp cho bảng dữ liệu.
  - Font **tĩnh**, nên khai báo từng weight: 400, 500, 600, 700.
  - Dùng cho: mọi thứ còn lại (h2, h3, bảng, nút, ô nhập, nav).
- Font dự phòng: `ui-rounded, "Segoe UI", system-ui, sans-serif` cho tiêu đề, và `ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif` cho chữ thân.
- Lý do không dùng Nunito cho chữ thân: ở 12–14px trong bảng dày đặc, Nunito hẹp và nhạt hơn, dấu tiếng Việt chồng nhau dễ khó đọc. Be Vietnam Pro rõ hơn. Quicksand có nét quá mảnh cho tiêu đề đậm nên không chọn.
- Số trong bảng dùng `font-variant-numeric: tabular-nums` để cột thẳng hàng.

| Token | Cỡ / dòng | Font · Weight | Dùng cho |
|---|---|---|---|
| `display` | 30 / 36 | Nunito 900 | lời chào trong banner |
| `h1` | 26 / 32 | Nunito 800 | tiêu đề màn hình ("Lớp học của tôi") |
| `stat` | 28 / 32 | Nunito 800 | số trong thẻ thống kê, "34/36" |
| `h2` | 20 / 28 | Be Vietnam Pro 700 | tiêu đề modal, tên HS ở màn nhỏ |
| `h3` | 16 / 24 | Be Vietnam Pro 700 | tiêu đề thẻ ("Lịch dạy hôm nay · Today") |
| `body` | 16 / 24 | Be Vietnam Pro 400 | nội dung nhận xét, ô nhập, đoạn văn |
| `body-sm` | 14 / 20 | Be Vietnam Pro 400–600 | bảng, danh sách, nút, chip, nav (tiếng Việt) |
| `caption` | 12 / 16 | Be Vietnam Pro 400–600 | phụ đề tiếng Anh, ngày, nhãn cột, nhãn placeholder |

Cỡ **tối thiểu 12px**. Mockup có chữ 10–11px (phụ đề tiếng Anh ở nav, slogan, ghi chú), nên tăng lên 12px (xem lệch L9). Tiêu đề trang dùng chữ hoa đầu câu, không VIẾT HOA TOÀN BỘ.

### 2.3 Khoảng cách và bố cục

- Thang khoảng cách: **bội số của 4px** (Tailwind v4 mặc định `--spacing: 0.25rem`). Hay dùng: 4, 8, 12, 16, 18*, 20, 24, 28, 32. (*18 là khoảng cách giữa các khối trong mockup, dùng `gap-[18px]` hoặc token `--sp-gap-section`.)
- Padding thẻ: 16–18px (thẻ thường), 20px (thẻ hồ sơ), 24px (modal).
- Khoảng cách các thẻ: 12px (hàng thẻ thống kê), 16px (lưới thẻ), 18px (cột lớn).

| Token layout | Giá trị |
|---|---|
| `--sp-sidebar-w` | 220px |
| `--sp-rail-w` | 72px (sidebar thu gọn) |
| `--sp-topbar-h` | 44px (chiều cao các phần tử), hàng topbar cao 68px |
| `--sp-right-rail-w` | 250px (Dashboard), 300px (Hồ sơ HS) |
| `--sp-content-px` | 28px (≥ 1280), 20px (768–1279), 16px (< 768) |
| `--sp-content-max` | 1440px (màn rất rộng thì căn giữa) |
| `--sp-tabbar-h` | 64px + safe-area (điện thoại) |
| Vùng bấm tối thiểu | 44×44px |

### 2.4 Bo góc

| Token | px | Dùng cho |
|---|---|---|
| `rounded-sm` | 10 | dòng bảng, ô điểm nhỏ |
| `rounded-md` | 12 | nút nhỏ, logo, avatar vuông, ô placeholder nhỏ |
| `rounded-lg` | 14 | ô nhập, mục nav, dòng danh sách, toast |
| `rounded-xl` | 18 | thẻ thống kê, ô điểm danh, thẻ học liệu |
| `rounded-2xl` | 20 | thẻ nội dung chính |
| `rounded-3xl` | 24 | banner, modal, thẻ đăng nhập |
| `rounded-4xl` | 28 | khung minh hoạ đăng nhập |
| `rounded-full` | 9999 | nút pill, chip, avatar tròn |

### 2.5 Bóng

| Token | Giá trị | Dùng cho |
|---|---|---|
| `shadow-card` | `0 1px 2px rgba(17,82,41,.06), 0 4px 16px rgba(17,82,41,.06)` | thẻ trắng (rất nhẹ, giống mockup) |
| `shadow-raised` | `0 8px 24px rgba(17,82,41,.12)` | hover thẻ có thể bấm, dropdown, popover |
| `shadow-pop` | `0 20px 50px rgba(17,82,41,.18)` | modal, bottom sheet (cùng độ lớn bóng khung trong mockup, sắc xanh lá đậm của logo) |
| `shadow-glass` | xem 2.8 | thẻ kính đăng nhập |

### 2.6 Icon

- Bộ icon **Lucide** (giấy phép ISC). Nét 2px, cỡ 20px ở nav, 16–18px trong dòng chữ, 24px ở trạng thái trống. Icon đứng một mình phải có `aria-label`. Icon đi cùng chữ thì `aria-hidden`.
- Ô vuông nét viền 20×20 trong mockup sidebar là chỗ để icon. Thay bằng icon Lucide sau:

| Chỗ dùng | Icon Lucide |
|---|---|
| Trang chủ | `house` |
| Lớp học | `school` |
| Giáo án | `notebook-pen` |
| Sổ điểm | `clipboard-list` |
| Thư viện | `library` |
| Lịch dạy | `calendar-days` |
| Bài tập | `clipboard-check` |
| Phụ huynh | `users` |
| Báo cáo | `chart-column` |
| Cài đặt | `settings` |
| Tìm kiếm / Thông báo / Học kỳ | `search` / `bell` / `calendar-range` |
| Điểm danh nhanh | `user-check` |
| Có mặt / Vắng có phép / Vắng không phép | `check` / `file-text` / `x` |
| Cần quan tâm (cờ) | `flag` |
| Thêm / Sửa / Xoá / Thêm thao tác | `plus` / `pencil` / `trash-2` / `ellipsis` |
| Nhắn phụ huynh / Gọi / Xuất báo cáo | `message-circle` / `phone` / `file-down` |
| Hiện/ẩn số điện thoại | `eye` / `eye-off` |
| Sao lưu / Khôi phục | `download` / `upload` |
| Thành công / Cảnh báo / Lỗi / Thông tin | `circle-check` / `triangle-alert` / `circle-alert` / `info` |
| Ngày / Đêm / Tự động (đăng nhập) | `sun` / `moon` / `sun-moon` |
| Trước / sau, mở rộng sidebar | `chevron-left` / `chevron-right`, `panel-left-open` |

### 2.6b Logo Sprout: phiên bản, vị trí, kích thước

**Các phiên bản cần có** (người dùng hoặc designer cung cấp, **ưu tiên SVG**):

| Mã | Phiên bản | Dùng ở | Hiện có? |
|---|---|---|---|
| P5a | Lockup ngang màu gốc (mầm + chữ "Sprout") | sidebar, thẻ đăng nhập ban ngày, bản in | Có PNG 232×123 (**quá nhỏ**, có viền trắng thừa) |
| P5b | Lockup ngang **đảo màu** (chữ trắng/`#f3faf4`, lá `#2a9a5a` + `#a3d96b`) | thẻ đăng nhập ban đêm, banner đêm (nếu cần) | Chưa có |
| P5c | Biểu tượng mầm riêng, khung vuông, nền trong | sidebar thu gọn (rail), thanh trên điện thoại, favicon, apple-touch-icon | Chưa có (tạm cắt từ PNG, phần mầm chỉ khoảng 60px → mờ ở 2x) |
| P5d | Biểu tượng mầm trên nền tròn/vuông bo `brand-600` hoặc trắng | favicon 32, icon PWA 192/512 | Chưa có |

**Yêu cầu file:** SVG đã chuyển chữ thành nét (outline), cắt sát lockup (không viền trắng), nền trong suốt. Nếu chỉ có PNG thì cần ≥ 1024px chiều ngang. Vùng an toàn quanh logo ≥ chiều cao chữ "S". Không kéo giãn, không đổi màu lá, không đặt lockup màu gốc lên nền tối.

**Vị trí và kích thước:**

| Chỗ | Bố trí |
|---|---|
| **Sidebar đầy đủ (220px)** | Góc trên trái, padding 22×22 (chỗ ô "L" + chữ trong mockup). Lockup P5a **cao 36px** (rộng ≈ 133px). Dưới logo là slogan "Grow every lesson" (QĐ 12) caption 12 ink-500, cách 4px. Bấm logo → Trang chủ. `alt="Sprout"` |
| **Rail (72px)** | Biểu tượng P5c **32×32** căn giữa, cách trên 20px. Tooltip "Sprout · Trang chủ" |
| **Thanh trên điện thoại** | P5c 28×28 bên trái tiêu đề màn |
| **Thẻ đăng nhập ngày** | Đầu thẻ kính, căn trái, P5a **cao 40px**. Dưới là "Chào buổi sáng!" và tiêu đề "Đăng nhập" |
| **Thẻ đăng nhập đêm** | Cùng vị trí, dùng P5b cao 40px. Khi chưa có P5b: PNG gốc trên viên trắng (xem bảng token kính) |
| **Favicon / tab trình duyệt** | P5d 32×32, 180×180 (apple-touch). Tiêu đề tab: "Trang chủ · Sprout" |
| **Ảnh chia sẻ (P14)** | Lockup giữa nền `brand-50`, slogan dưới |

**Tạm thời khi chưa có SVG:**
- Dùng PNG hiện có, cắt viền trắng bằng CSS (`object-fit: contain` trong khung có tỉ lệ 3.7:1). Ghi chú "cần bản SVG" trong danh sách placeholder (mục 12).
- Rail và favicon có thể dùng tạm chữ "S" Nunito 900 màu trắng trên ô `brand-600` bo 12 (giống ô "L" trong mockup gốc).

### 2.7 Chuyển động

- Thời lượng: 150ms (hover, nhấn), 200ms (mở dropdown, toast), 250ms (modal), **1200ms** (chuyển ngày ↔ đêm ở trang đăng nhập). Easing `cubic-bezier(.2,.8,.2,1)`.
- Ô điểm danh khi đổi trạng thái: đổi màu nền 150ms và icon "nảy" nhẹ (scale 0.96 → 1).
- `@media (prefers-reduced-motion: reduce)`: tắt mọi chuyển động trang trí (linh vật lơ lửng, đom đóm nhấp nháy, shimmer skeleton, chuyển cảnh ngày/đêm). Chỉ giữ đổi màu tức thì.

### 2.8 Liquid glass (kính lỏng): trang đăng nhập và banner chào

**Phạm vi dùng:**
- **Đầy đủ** ở thẻ đăng nhập (quyết định 10).
- **Bản nhẹ** ("glass-lite") ở khối chữ của banner chào Trang chủ, khi banner dùng ảnh nền toàn khung (P1/P2). Mục đích là giữ chữ dễ đọc trên ảnh.
- **Không dùng** cho bảng dữ liệu, danh sách, ô điểm danh, modal hay sidebar. Nền trong suốt làm giảm độ đọc khi nhìn lâu, và blur tốn GPU trên máy cũ.

**Cấu trúc một thẻ kính** (4 lớp):
1. **Tint**: gradient nền bán trong suốt.
2. **Blur + saturate**: `backdrop-filter: blur(24px) saturate(180%)`. Phải kèm `-webkit-backdrop-filter` cho Safari.
3. **Viền sáng (specular rim)**: pseudo-element `::before` có viền 1px dạng gradient, sáng ở góc trên trái, mờ dần ở giữa, sáng lại nhẹ ở góc dưới phải.
4. **Ánh bóng bề mặt (sheen)**: `::after` có radial-gradient trắng mờ ở 1/3 phía trên. Kết hợp với `inset 0 1px 0` tạo cảm giác mặt kính cong.
- **Khúc xạ nhẹ**: mặc định giả lập bằng (3) + (4). Khúc xạ thật qua SVG `feDisplacementMap` trong `backdrop-filter: url(#...)` hiện **chỉ chạy trên Chromium** và tốn tài nguyên. Chỉ coi là tuỳ chọn nâng cao, **mặc định tắt**, phải thử trên máy giáo viên trước khi bật.

**Token kính:**

| Token | Ban ngày (rùa biển, đại dương) | Ban đêm (đom đóm) |
|---|---|---|
| `--glass-tint` | `linear-gradient(135deg, rgba(255,255,255,.80), rgba(255,255,255,.72))` | `linear-gradient(135deg, rgba(14,42,31,.74), rgba(10,32,24,.70))` |
| `--glass-blur` | `blur(24px) saturate(180%)` (điện thoại: `blur(14px) saturate(160%)`) | như ban ngày |
| `--glass-rim` | `linear-gradient(135deg, rgba(255,255,255,.95), rgba(255,255,255,.20) 40%, rgba(255,255,255,.08) 60%, rgba(255,255,255,.55))` | `linear-gradient(135deg, rgba(163,217,107,.55), rgba(255,255,255,.10) 40%, rgba(255,255,255,.04) 60%, rgba(163,217,107,.30))` |
| `--glass-sheen` | `radial-gradient(120% 60% at 20% 0%, rgba(255,255,255,.55), transparent 60%)` | `radial-gradient(120% 60% at 20% 0%, rgba(163,217,107,.16), transparent 60%)` |
| `--glass-shadow` | `inset 0 1px 0 rgba(255,255,255,.9), inset 0 -1px 0 rgba(255,255,255,.25), 0 24px 60px rgba(10,40,110,.28), 0 2px 6px rgba(10,40,110,.12)` | `inset 0 1px 0 rgba(163,217,107,.25), 0 24px 60px rgba(0,0,0,.45), 0 0 40px rgba(163,217,107,.12)` |
| `--glass-text` | `#0f1b33` | `#ffffff` |
| `--glass-text-2` | `#2a3a58` | `#d7eadf` |
| `--glass-link` | `#115229` (brand-800) | `#b9e48c` (leaf-200) |
| `--glass-input-bg` | `rgba(255,255,255,.96)` | `rgba(6,22,15,.72)` |
| `--glass-input-border` | `#7f90aa` | `rgba(255,255,255,.40)` |
| `--glass-input-text` / placeholder | `#0f1b33` / `#5b6b84` | `#ffffff` / `#b9cfc2` |
| Nút chính (màu thương hiệu) | nền `#1f7d47` (brand-600), chữ trắng, hover `#186a3b` | nền `#a3d96b` (leaf-300), chữ `#115229` (brand-800), hover `#b9e48c` |
| Logo | lockup màu gốc đặt thẳng trên kính | lockup **đảo màu** (chữ trắng, lá giữ xanh lá + xanh non). Khi chưa có SVG: đặt PNG gốc trên "viên" trắng `rgba(255,255,255,.92)` bo 14, padding 6×10 |
| Nút phụ | nền `rgba(255,255,255,.6)`, viền `#7f90aa`, chữ `#0f1b33` | nền `rgba(255,255,255,.08)`, viền `rgba(255,255,255,.40)`, chữ `#ffffff` |
| `--glass-solid` (fallback) | `rgba(255,255,255,.94)` | `rgba(10,32,24,.94)` |

**Kiểm tra tương phản trên kính (tính cho trường hợp xấu nhất):**
- Ban ngày: giả sử phía sau thẻ là vùng **tối nhất** của ảnh đại dương (khoảng `#0b1f5c`), tint mỏng nhất α = .72 → nền hiệu dụng khoảng `#bbc0d1`.
  - `#0f1b33`: 9.4:1 (đạt).
  - `#2a3a58`: 6.3:1 (đạt).
  - Link `#115229`: 5.1:1 (đạt). **Không dùng** `#186a3b` (khoảng 3.7:1) và `#34476a` (khoảng 4.0:1) làm chữ nhỏ trên kính ban ngày.
  - Nút chính `#1f7d47` là nền đặc, chữ trắng 5.14:1.
  - **Hài hoà với nền đại dương**: xanh lá thương hiệu đứng cạnh xanh biển (hai màu gần nhau trên vòng màu) cho cảm giác "mầm cây bên bờ biển". Nút xanh lá nổi rõ trên kính trắng, không bị chìm vào nền xanh dương.
- Ban đêm: giả sử phía sau là vùng **sáng nhất** (quầng sáng đom đóm, khoảng `#d4ff8a`), tint mỏng nhất α = .70 → nền hiệu dụng khoảng `#456037`.
  - Chữ trắng: 7.0:1.
  - `#d7eadf`: 5.6:1.
  - Link `#b9e48c`: 4.9:1 (đều đạt).
  - **Không dùng** `#a3d96b` cho chữ nhỏ trên kính đêm (chỉ khoảng 4.3:1). Nó chỉ dùng cho nền nút (chữ `#115229` 5.61:1) và chữ lớn.
  - Nếu hạ tint xuống .62 thì `#d7eadf` rớt xuống khoảng 4.3:1, nên **không giảm α dưới .70**.
  - **Hài hoà với nền đom đóm**: nền xanh lá tối + nút xanh non chính là bảng màu logo. Đây là chế độ "đúng thương hiệu" nhất.
- Chữ trong ô nhập luôn nằm trên `--glass-input-bg` gần đặc, nên tương phản giống nền đặc.
- Blur làm vùng sáng/tối phía sau trung bình hoá, nên thực tế tương phản còn cao hơn mức tính trên.

**Fallback và trợ năng:**
- `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` → dùng `--glass-solid`, bỏ sheen.
- `@media (prefers-reduced-transparency: reduce)` → dùng `--glass-solid`, bỏ blur. Hiện mới Chromium hỗ trợ media query này, trình duyệt khác bỏ qua.
- `@media (forced-colors: active)` → bỏ nền và hiệu ứng, viền `1px solid CanvasText`.
- `@media (prefers-reduced-motion: reduce)` → không chuyển cảnh mờ dần ngày/đêm, không cho linh vật/đom đóm chuyển động.
- Màn < 768px: blur 14px để đỡ nặng máy cũ.

Mẫu CSS tham khảo để web-developer chép (đây là công thức hiển thị, không phải logic app):

```css
.sp-glass {
  position: relative; isolation: isolate;
  background: var(--glass-tint);
  -webkit-backdrop-filter: var(--glass-blur);
  backdrop-filter: var(--glass-blur);
  box-shadow: var(--glass-shadow);
  border-radius: 24px;
  color: var(--glass-text);
}
.sp-glass::before {               /* viền sáng (specular rim) */
  content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px;
  background: var(--glass-rim);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude;
  pointer-events: none;
}
.sp-glass::after {                /* ánh bóng bề mặt (sheen) */
  content: ""; position: absolute; inset: 0; border-radius: inherit; z-index: -1;
  background: var(--glass-sheen); pointer-events: none;
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .sp-glass { background: var(--glass-solid); }
  .sp-glass::after { display: none; }
}
@media (prefers-reduced-transparency: reduce) {
  .sp-glass { background: var(--glass-solid); -webkit-backdrop-filter: none; backdrop-filter: none; }
  .sp-glass::after { display: none; }
}
@media (forced-colors: active) {
  .sp-glass { background: Canvas; border: 1px solid CanvasText; box-shadow: none; }
  .sp-glass::before, .sp-glass::after { display: none; }
}
@media (max-width: 767px) { .sp-glass { --glass-blur: blur(14px) saturate(160%); } }
```

**Glass-lite cho banner Trang chủ:** chỉ áp cho khối chữ (lời chào + nút) khi banner có ảnh nền.
- Ban ngày: tint `rgba(255,255,255,.62)`, blur 12px, không có rim gradient. Viền `1px solid rgba(255,255,255,.7)`.
- Ban đêm: tint `rgba(10,32,24,.66)`, blur 12px.
- Khi còn dùng gradient (chưa có ảnh P1/P2), **không cần kính**, giữ gradient như mockup.

### 2.9 Chế độ ngày/đêm theo giờ thực

| Chế độ | Khung giờ (đồng hồ máy) | Áp dụng |
|---|---|---|
| **Ngày** | **06:00 – 17:59** | Đăng nhập sáng (rùa biển, đại dương), banner chào ngày |
| **Đêm** | **18:00 – 05:59** | Đăng nhập tối (đom đóm), banner chào đêm |

- **Lời chào** chia nhỏ hơn: "Chào buổi sáng" (05:00–10:59), "Chào buổi trưa" (11:00–12:59), "Chào buổi chiều" (13:00–17:59), "Chào buổi tối" (18:00–04:59).
- **Tự chuyển khi đang mở trang**, không cần tải lại:
  - Hẹn giờ đúng mốc chuyển kế tiếp (06:00 hoặc 18:00).
  - Kiểm tra lại mỗi 60 giây.
  - Kiểm tra lại khi tab được mở lại (`visibilitychange`), phòng trường hợp máy ngủ.
- **Hiệu ứng chuyển**:
  - Hai lớp cảnh nền (ngày, đêm) xếp chồng. Lớp mới mờ dần hiện ra trong 1200ms, dùng `opacity` (rẻ cho GPU).
  - Thẻ kính đổi biến màu bằng `transition` 600ms (tint, chữ, viền).
  - Linh vật cũ mờ đi và trượt xuống 8px. Linh vật mới mờ dần hiện ra và trượt lên.
  - Khi có `prefers-reduced-motion`: đổi tức thì.
- **Công tắc nhỏ** ở góc phải trên trang đăng nhập: `[sun-moon Tự động] [sun Ngày] [moon Đêm]` (segmented, mặc định Tự động).
  - Giúp người dùng duyệt cả 2 giao diện bất kỳ lúc nào.
  - Lựa chọn lưu ở `localStorage`, chỉ là tuỳ chọn giao diện, không phải dữ liệu học sinh.
- Trang chủ dùng **cùng mốc** cho banner. Cài đặt > Giao diện có tuỳ chọn "Banner theo giờ / Luôn ban ngày".

### 2.10 Token cho web-developer (chép thẳng)

**`app/globals.css` (Tailwind CSS v4):**

```css
@import "tailwindcss";

/* Bỏ bảng màu mặc định của Tailwind để chỉ dùng màu của Sprout */
@theme {
  --color-*: initial;
  --color-white: #ffffff;
  --color-black: #000000;

  /* Brand — xanh lá Sprout (logo: #115229, #2a9a5a, #a3d96b) */
  --color-brand-50:  #f3faf4;
  --color-brand-100: #e6f5e9;
  --color-brand-150: #dcf0e1;
  --color-brand-200: #cdebd5;
  --color-brand-300: #a8dbb7;
  --color-brand-400: #8cc9a0;
  --color-brand-500: #2a9a5a;  /* lá trái logo — chỉ icon/chữ lớn */
  --color-brand-600: #1f7d47;  /* nền nút chính, chữ trắng 5.14:1 */
  --color-brand-700: #186a3b;  /* chữ xanh lá nhỏ, hover */
  --color-brand-800: #115229;  /* chữ logo */
  --color-brand-900: #0b3a1c;
  --color-leaf-100:  #eef8e2;
  --color-leaf-200:  #b9e48c;  /* chữ nhỏ trên nền tối */
  --color-leaf-300:  #a3d96b;  /* lá phải logo — cấm làm chữ trên nền sáng */

  /* Sky — xanh dương phụ (từ mockup gốc) */
  --color-sky-50:  #f6faff;
  --color-sky-100: #eaf4ff;
  --color-sky-200: #dbeaff;
  --color-sky-300: #bfe0ff;
  --color-sky-600: #0a6cff;
  --color-sky-700: #0752c4;
  --color-sky-800: #063f9a;

  /* Ink (chữ) */
  --color-ink-900: #0f1b33;
  --color-ink-700: #34476a;
  --color-ink-650: #2a3a58;
  --color-ink-600: #44546f;
  --color-ink-500: #5b6b84;
  --color-ink-400: #64748b;
  --color-ink-300: #7f90aa;

  /* Đường kẻ & bề mặt */
  --color-line-200: #d3e5d9;
  --color-line-100: #deede3;
  --color-track:    #e2f0e6;
  --color-surface:        #ffffff;
  --color-surface-alt:    #f5faf6;
  --color-surface-muted:  #eff5f1;
  --color-surface-sunken: #f2f8f4;

  /* Ngữ nghĩa */
  --color-success-50:  #e3f8e8;
  --color-success-600: #1b7a3a;
  --color-success-700: #17703a;
  --color-warning-50:  #fff0dc;
  --color-warning-700: #a85a05;
  --color-danger-50:   #ffe3e3;
  --color-danger-700:  #a52a2a;
  --color-violet-50:   #ede7ff;
  --color-violet-100:  #dcd3ff;
  --color-violet-600:  #5b3fd0;
  --color-violet-700:  #4b2fb8;
  --color-teal-50:     #dff5f3;
  --color-teal-700:    #0f6b62;
  --color-pink-50:     #fde7f3;
  --color-pink-700:    #9d2a6c;

  /* Ban đêm (đom đóm) */
  --color-night-900: #0e2a1f;
  --color-night-800: #123d2b;
  --color-night-700: #1d5a3c;
  --color-mist-200:  #d7eadf;

  /* Avatar */
  --color-avatar-1: #ffd7a8;
  --color-avatar-2: #bfe6c8;
  --color-avatar-3: #d5cdfa;
  --color-avatar-4: #bcdcff;
  --color-avatar-5: #ffc9c9;
  --color-avatar-6: #f6e3a1;

  /* Chữ */
  --text-caption: 12px;  --text-caption--line-height: 16px;
  --text-body-sm: 14px;  --text-body-sm--line-height: 20px;
  --text-body:    16px;  --text-body--line-height: 24px;
  --text-h3:      16px;  --text-h3--line-height: 24px;
  --text-h2:      20px;  --text-h2--line-height: 28px;
  --text-h1:      26px;  --text-h1--line-height: 32px;
  --text-stat:    28px;  --text-stat--line-height: 32px;
  --text-display: 30px;  --text-display--line-height: 36px;

  /* Bo góc (ghi đè thang mặc định) */
  --radius-sm:  10px;
  --radius-md:  12px;
  --radius-lg:  14px;
  --radius-xl:  18px;
  --radius-2xl: 20px;
  --radius-3xl: 24px;
  --radius-4xl: 28px;

  /* Bóng */
  --shadow-card:   0 1px 2px rgba(17,82,41,.06), 0 4px 16px rgba(17,82,41,.06);
  --shadow-raised: 0 8px 24px rgba(17,82,41,.12);
  --shadow-pop:    0 20px 50px rgba(17,82,41,.18);

  /* Chuyển động */
  --ease-sp: cubic-bezier(.2,.8,.2,1);

  /* Breakpoint: giữ mặc định md=48rem(768), lg=64rem(1024), xl=80rem(1280) */
}

/* Font nạp bằng next/font, xem bên dưới. Dùng: font-sans (mặc định), font-display (tiêu đề) */
@theme inline {
  --font-sans: var(--font-be-vietnam-pro), ui-sans-serif, system-ui, "Segoe UI", Roboto, Arial, sans-serif;
  --font-display: var(--font-nunito), ui-rounded, "Segoe UI", system-ui, sans-serif;
}

:root {
  /* Layout */
  --sp-sidebar-w: 220px;
  --sp-rail-w: 72px;
  --sp-right-rail-w: 250px;
  --sp-profile-rail-w: 300px;
  --sp-content-px: 28px;
  --sp-gap-section: 18px;
  --sp-tabbar-h: 64px;
  --sp-hit: 44px;
  --sp-logo-h: 36px;        /* lockup ở sidebar */
  --sp-logo-h-login: 40px;  /* lockup ở thẻ đăng nhập */
  --sp-mark: 32px;          /* biểu tượng mầm ở rail */

  /* Nền */
  --sp-app-bg: linear-gradient(160deg, #eef8f0, #f7fbf8);
  --sp-banner-day:   linear-gradient(120deg, #bfe0ff, #dff0ff);           /* trời/biển — cảnh rùa biển */
  --sp-banner-night: linear-gradient(120deg, #0e2a1f, #123d2b 55%, #1d5a3c); /* đom đóm */
  --sp-game-card:    linear-gradient(140deg, #dcd3ff, #c6dcff);
  --sp-login-day:    linear-gradient(160deg, #1b4fd6 0%, #2a7bff 35%, #6ec6ff 75%, #bfe0ff 100%);
  --sp-login-night:  radial-gradient(80% 60% at 60% 35%, #1d5a3c 0%, #123d2b 45%, #0b2018 100%);

  /* Focus */
  --sp-focus: 0 0 0 2px #ffffff, 0 0 0 4px #1f7d47;
}
[data-daypart="night"] { --sp-focus: 0 0 0 2px #0e2a1f, 0 0 0 4px #a3d96b; }
@media (max-width: 1279px) { :root { --sp-content-px: 20px; } }
@media (max-width: 767px)  { :root { --sp-content-px: 16px; } }

/* Kính: mặc định là giao diện ngày. Gắn data-daypart="night" lên <html> hoặc vùng chứa để đổi sang đêm */
:root, [data-daypart="day"] {
  --glass-tint: linear-gradient(135deg, rgba(255,255,255,.80), rgba(255,255,255,.72));
  --glass-blur: blur(24px) saturate(180%);
  --glass-rim: linear-gradient(135deg, rgba(255,255,255,.95), rgba(255,255,255,.20) 40%, rgba(255,255,255,.08) 60%, rgba(255,255,255,.55));
  --glass-sheen: radial-gradient(120% 60% at 20% 0%, rgba(255,255,255,.55), transparent 60%);
  --glass-shadow: inset 0 1px 0 rgba(255,255,255,.9), inset 0 -1px 0 rgba(255,255,255,.25), 0 24px 60px rgba(10,40,110,.28), 0 2px 6px rgba(10,40,110,.12);
  --glass-text: #0f1b33;  --glass-text-2: #2a3a58;  --glass-link: #115229;
  --glass-input-bg: rgba(255,255,255,.96);  --glass-input-border: #7f90aa;
  --glass-input-text: #0f1b33;  --glass-placeholder: #5b6b84;
  --glass-btn-bg: #1f7d47;  --glass-btn-bg-hover: #186a3b;  --glass-btn-fg: #ffffff;
  --glass-solid: rgba(255,255,255,.94);
}
[data-daypart="night"] {
  --glass-tint: linear-gradient(135deg, rgba(14,42,31,.74), rgba(10,32,24,.70));
  --glass-rim: linear-gradient(135deg, rgba(163,217,107,.55), rgba(255,255,255,.10) 40%, rgba(255,255,255,.04) 60%, rgba(163,217,107,.30));
  --glass-sheen: radial-gradient(120% 60% at 20% 0%, rgba(163,217,107,.16), transparent 60%);
  --glass-shadow: inset 0 1px 0 rgba(163,217,107,.25), 0 24px 60px rgba(0,0,0,.45), 0 0 40px rgba(163,217,107,.12);
  --glass-text: #ffffff;  --glass-text-2: #d7eadf;  --glass-link: #b9e48c;
  --glass-input-bg: rgba(6,22,15,.72);  --glass-input-border: rgba(255,255,255,.40);
  --glass-input-text: #ffffff;  --glass-placeholder: #b9cfc2;
  --glass-btn-bg: #a3d96b;  --glass-btn-bg-hover: #b9e48c;  --glass-btn-fg: #115229;
  --glass-solid: rgba(10,32,24,.94);
}

body { background: var(--sp-app-bg); color: var(--color-ink-900); font-family: var(--font-sans); }
h1, .font-display { font-family: var(--font-display); }
:focus-visible { outline: none; box-shadow: var(--sp-focus); border-radius: inherit; }
.tabular { font-variant-numeric: tabular-nums; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}
```

**Nạp font (Next.js App Router), `app/layout.tsx`:**

```ts
import { Be_Vietnam_Pro, Nunito } from "next/font/google";
const beVietnam = Be_Vietnam_Pro({
  subsets: ["vietnamese", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});
const nunito = Nunito({          // variable font: không cần liệt kê weight
  subsets: ["vietnamese", "latin"],
  display: "swap",
  variable: "--font-nunito",
});
// <html lang="vi" className={`${beVietnam.variable} ${nunito.variable}`}>
// metadata: title template "%s · Sprout"
```

Lưu ý:
- Tên lớp Tailwind sinh ra từ token, ví dụ `bg-brand-600`, `text-brand-700`, `bg-sky-200 text-sky-700`, `text-ink-500`, `font-display`, `rounded-2xl` (20px), `shadow-card`, `text-body-sm`.
- Tiền tố biến layout là `--sp-` (Sprout), thay cho `lv` (Lớp Vui) ở bản trước. Class kính là `.sp-glass`.

---

## 3. Component

Kí hiệu trong wireframe: `[Nút]` là nút, `( chip )` là chip/pill, `[icon:tên]` là icon Lucide, `▾` là dropdown, `▌` là mục đang chọn.

### 3.1 Sidebar (≥ 1280px)

```
┌──────────────────────┐  rộng 220, nền rgba(255,255,255,.7), viền phải line-100
│ [mầm] Sprout         │  lockup P5a cao 36 (≈133 rộng), padding 22, bấm → Trang chủ
│ Dạy·Kết nối·Theo dõi │  caption 12 ink-500, cách logo 4px
│                      │
│▌[house] Trang chủ    │  mục nav: cao 48 (≥44), padding 9×12, bo 14
│         Home         │  dòng VN 14/600 + dòng EN 12 (opacity .7)
│  [school] Lớp học    │  đang chọn: nền brand-200, chữ+icon brand-700
│  [notebook-pen] Giáo án        (Sắp có) │  chưa chọn: chữ ink-600, hover nền brand-100
│  [clipboard-list] Sổ điểm      (Sắp có) │
│  [library] Thư viện            (Sắp có) │  "Sắp có": chip caption nền surface-muted,
│  [calendar-days] Lịch dạy      (Sắp có) │  chữ ink-500. Bấm vào thì mở trang "Sắp có"
│  [clipboard-check] Bài tập     (Sắp có) │
│  [users] Phụ huynh             (Sắp có) │
│  [chart-column] Báo cáo        (Sắp có) │
│          (khoảng trống co giãn)         │
│ ┌──────────────────┐ │  Thẻ "Mẹo hôm nay · Tip": nền brand-150, bo 18
│ │Mẹo hôm nay · Tip │ │  tiêu đề 13/700 brand-700, nội dung 12 ink-700
│ │Nhận xét ngắn mỗi │ │  [Viết nhận xét] nút nhỏ brand-600 → mở hồ sơ HS
│ │tuần giúp PH ...  │ │  gần nhất chưa có nhận xét trong tuần
│ │ [Viết nhận xét]  │ │  Ẩn ở màn < 1280 và khi chiều cao < 760
│ └──────────────────┘ │
│ ┌──────────────────┐ │  Thẻ giáo viên: nền trắng, bo 16
│ │(LA) Cô Lan Anh [settings]│ avatar P7 36px, tên 13/700
│ │   GV chủ nhiệm 5A│ │  bấm thẻ → menu: Hồ sơ & cài đặt · Sao lưu ngay · Đăng xuất
│ └──────────────────┘ │  [settings] 44×44 → /cai-dat
└──────────────────────┘
```

Thứ tự mục nav giữ đúng mockup. Mục chưa làm (theo milestone) có nhãn "Sắp có". Khi milestone xong thì bỏ nhãn.

### 3.2 Topbar

```
[icon:search] Tìm học sinh, giáo án, học liệu… · Search   Ctrl K │      (Học kỳ 1 · 2026–2027 ▾)  ([bell] 3 thông báo)
└── pill rộng 380, cao 44, nền trắng, viền line-200 ─────────┘      └ pill cao 44, 14/600, viền line-200 ┘
```

- **Tìm kiếm**: gõ từ 2 ký tự thì hiện dropdown (tối đa 8 kết quả, nhóm "Học sinh"). Tìm được khi gõ **không dấu**. Phần khớp in đậm. Dùng phím ↑↓ để chọn, Enter để mở hồ sơ. Phím tắt `/` hoặc `Ctrl K`.
  - Không có kết quả: "Không thấy học sinh nào khớp với "nguyen al". Thử gõ tên gọi, ví dụ "an"."
  - Từ M5 có thêm nhóm "Giáo án". Từ M6 có thêm nhóm "Học liệu".
- **Học kỳ**: dropdown "Học kỳ 1 · 2026–2027 / Học kỳ 2 · 2026–2027". Đổi kỳ mặc định ở Sổ theo dõi và thống kê.
- **Thông báo**: badge đếm số. Popover (rộng 360) liệt kê **nhắc việc tạo trên máy** (không phải tin nhắn từ ngoài), ví dụ:
  - "Lớp 5A chưa điểm danh hôm nay" → [Điểm danh]
  - "Đã 9 ngày chưa sao lưu" → [Sao lưu ngay]
  - "4 em chưa có điểm KTĐK cuối HK1 môn Toán" (từ M3)
- Ở 768–1279: ô tìm kiếm co giãn (min 240), chip học kỳ rút gọn "HK1 ▾", thông báo chỉ còn icon chuông + badge.
- Ở < 768: xem mục 10.

### 3.3 Thẻ thống kê (Stat card)

Nền tint, bo 18, padding 14×16, không viền. Nhãn 12/400 ink-700, số 28/800 ink-900, dòng phụ 12 ink-700 (tuỳ chọn). Cả thẻ bấm được (mở màn liên quan), hover dùng `shadow-raised`.

Bốn thẻ ở Trang chủ: `Học sinh` (sky-200) · `Có mặt hôm nay` (success-50) · `Bài chờ chấm` (warning-50) · `Cần quan tâm` (violet-50).

### 3.4 Banner chào theo buổi

```
┌─────────────────────────────────────────────────────────────────┐ cao 190, bo 24
│ Chào buổi sáng,                                     ┌─────────────┐│ ngày: --sp-banner-day
│ Cô Lan Anh!            ← brand-700, Nunito 30/900   │ P1 · Banner  ││ đêm:  --sp-banner-night, chữ trắng,
│ Hôm nay lớp 5A có 4 tiết · 4 periods today           │ ngày · Rùa   ││       tên GV màu leaf-300
│ [Điểm danh lớp 5A →]   ← nút brand-600 theo ngữ cảnh │ biển 400×400 ││
│                                                     └─────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

- **Nút trong banner theo ngữ cảnh** (mỗi lúc chỉ một nút):
  1. Chưa điểm danh hôm nay → "Điểm danh lớp 5A →".
  2. Đã điểm danh → "Xem lịch dạy hôm nay →" (M1–M3: cuộn xuống thẻ lịch).
  3. Từ M5, khi có giáo án nháp → "Tiếp tục soạn bài →" (đúng như mockup).
- Ban ngày: nền trời/biển xanh dương nhạt (giữ từ mockup, hợp linh vật rùa biển). Tên GV và nút dùng xanh lá thương hiệu, tạo điểm nhấn "mầm cây" trên nền trời.
- Ban đêm: nền xanh lá tối, nút chính nền `leaf-300` chữ `brand-800`. Linh vật đom đóm (P2/P3-đêm).
- Khi có ảnh nền toàn khung (P1/P2 kích thước 1200×320): khối chữ đặt trên panel glass-lite (2.8).

### 3.5 Bảng dữ liệu

- Thẻ trắng bo 20, padding 16×18. Dòng tiêu đề cột 12/600 ink-500. Dòng dữ liệu cao 48 (≥44), chữ 14, bo 10. Dòng chẵn nền `surface-alt`. Hover dùng nền `brand-100`.
- Cả dòng bấm được để mở chi tiết. Nút thao tác của dòng (`[ellipsis]` 44×44) ở cuối dòng.
- Cột số căn phải và dùng `tabular-nums`. Tên HS có avatar chữ cái 28px.
- Dòng tiêu đề bám dính (sticky) khi cuộn. Bảng dài thì cuộn bên trong thẻ, không cuộn cả trang.
- < 768: bảng chuyển thành danh sách thẻ (avatar, tên, 1–2 chip trạng thái, `chevron-right`).

### 3.6 Chip / Tag / Huy hiệu mức

| Loại | Kiểu |
|---|---|
| Chip lọc (Tất cả / Cần quan tâm / Tổ) | pill cao 36 (vùng bấm 44 nhờ padding ngoài), 12–14/600. Đang chọn: nền brand-150 + chữ brand-700 + viền brand-600 1px. Chưa chọn: nền surface-muted, chữ ink-700 |
| Tag học sinh ("Chăm chỉ", "Cần luyện đọc") | pill 12/600. Tích cực: success-50/success-700. Cần hỗ trợ: warning-50/warning-700. Trung tính: violet-50/violet-700. Có nút `x` 24px (vùng bấm 44) khi ở chế độ sửa |
| Mức môn học | `T` Hoàn thành tốt: success-50/success-700 · `H` Hoàn thành: sky-200/sky-700 · `C` Chưa hoàn thành: warning-50/warning-700 · `—` Chưa đánh giá: surface-muted/ink-500 |
| Mức phẩm chất, năng lực | `T` Tốt (success) · `Đ` Đạt (sky) · `C` Cần cố gắng (warning) |
| Điểm danh | `✓` Có mặt: success · `P` Vắng có phép: warning · `K` Vắng không phép: danger |
| "Sắp có" | caption, nền surface-muted, chữ ink-500 |
| "Mẫu" | caption, nền violet-50, chữ violet-700. Gắn ở thẻ có nội dung mẫu tĩnh |

Mức "Chưa hoàn thành" dùng **màu cam**, không dùng đỏ, vì đây là thông tin cần hỗ trợ chứ không phải lỗi. Màu đỏ chỉ dùng cho vắng không phép, xoá và lỗi hệ thống.

### 3.7 Nút

| Biến thể | Kiểu | Cao |
|---|---|---|
| Primary | nền brand-600, chữ trắng 14/600, hover brand-700, nhấn scale .98 | 44 (md), 48 (lg: đăng nhập, Lưu điểm danh) |
| Soft (phụ) | nền brand-150, chữ brand-700 | 44 |
| Outline | nền trắng, viền line-200, chữ ink-900 (giống chip "Học kỳ" của mockup) | 44 |
| Ghost | không nền, chữ brand-700, hover brand-100 | 44 |
| Danger | nền danger-700, chữ trắng | 44 |
| Icon | 44×44, bo full, icon 20 | 44 |
| Dashed "+ Thêm" | viền 2px dashed `#b9d0ee`, chữ ink-500 (giống "+ Thêm hoạt động") | 44 |

- Tất cả nút đều là pill (bo full), giống mockup. Riêng nút kéo dài cả chiều ngang thẻ (ví dụ "+ Giao bài tập mới") bo 12 như mockup.
- Disabled: opacity .5, con trỏ not-allowed, kèm tooltip lý do ("Sắp có ở bản sau").
- Loading: spinner 16px thay icon, chữ đổi thành dạng đang làm ("Đang lưu…"), giữ nguyên chiều rộng.

### 3.8 Ô nhập

- Cao 46 (như mockup), bo 14, nền trắng, viền `ink-300 #7f90aa`, chữ 16, placeholder `ink-400`.
- Nhãn phía trên 12/600 ink-900 (như mockup). Ô bắt buộc có dấu `*`. Gợi ý dưới ô 12 ink-500.
- Focus: viền brand-600 + `--sp-focus`. Lỗi: viền danger-700, dòng lỗi 12 danger-700 kèm icon `circle-alert`. Câu báo lỗi nói cách sửa ("Nhập số nguyên từ 0 đến 10").
- Ô số điểm KTĐK: rộng 56, căn giữa, `inputmode="numeric"`, chỉ nhận số nguyên 0–10.
- Segmented control (T/H/C, Nam/Nữ, Theo kỳ/Cả năm): mỗi nút ≥ 44×44, nhóm có viền ink-300, nút chọn tô màu theo mức.
- Textarea nhận xét: tối thiểu 3 dòng, có đếm ký tự khi > 300.

### 3.9 Modal và bottom sheet

- Modal: rộng tối đa 480 (form) hoặc 640 (xem trước khôi phục). Bo 24, padding 24, `shadow-pop`, nền phủ `rgba(15,27,51,.45)`.
- Tiêu đề h2, nút đóng `x` 44×44 ở góc. Hàng nút căn phải: [Huỷ] (outline) [Hành động] (primary hoặc danger).
- Giữ focus trong modal, Esc để đóng, focus ban đầu ở ô đầu tiên. Với hộp xác nhận xoá, focus ban đầu ở **[Huỷ]**.
- < 768: modal thành bottom sheet (bo trên 24, có thanh kéo), nút xếp dọc và kéo dài toàn chiều ngang.

### 3.10 Toast

- Vị trí: góc dưới phải (desktop), hoặc phía trên thanh tab (điện thoại). Rộng 360, bo 14, nền trắng, `shadow-raised`, viền trái 4px màu theo loại.
- Có icon + 1 câu + (tuỳ chọn) nút [Hoàn tác].
- Thành công tự ẩn sau 5 giây. Lỗi không tự ẩn.
- `role="status"` (`aria-live="polite"`). Riêng lỗi dùng `role="alert"`.
- Ví dụ:
  - "Đã lưu điểm danh 02/12 · 34/36 có mặt" [Hoàn tác]
  - "Đã thêm nhận xét cho Minh Khang"
  - "Đã xoá học sinh Lê Gia Hân" [Hoàn tác] (giữ 10 giây trước khi xoá hẳn)

### 3.11 Trạng thái tải / rỗng / lỗi

| Trạng thái | Thiết kế |
|---|---|
| **Đang tải** | Skeleton có cùng hình khối với nội dung thật (thanh xám `surface-muted` bo tròn, shimmer 1.2s, tắt khi reduced-motion). Chỉ hiện nếu tải lâu hơn 300ms, tránh nhấp nháy (IndexedDB thường nhanh). Nút đang xử lý dùng spinner trong nút |
| **Rỗng** | Giữa thẻ: placeholder minh hoạ P13 (240×180), tiêu đề 16/700, 1 câu hướng dẫn 14 ink-500, 1 nút chính. Ví dụ ở mục 9 |
| **Lỗi** | Thẻ nền danger-50, icon `circle-alert` danger-700, câu nói rõ chuyện gì xảy ra và nên làm gì, nút [Thử lại] + nút phụ phù hợp. Không hiện mã lỗi kỹ thuật (để trong "Chi tiết" thu gọn) |
| **Ngoại tuyến** | App chạy trên máy nên vẫn dùng được, không cần báo |
| **Chế độ ẩn danh / bộ nhớ bị chặn** | Băng cảnh báo cam trên đầu app: "Trình duyệt đang chặn lưu dữ liệu (có thể do chế độ ẩn danh). Dữ liệu sẽ mất khi đóng cửa sổ." |

### 3.12 Placeholder hình

```
┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  viền 2px dashed brand-400, nền rgba(255,255,255,.5)
   [icon:image]                    (ô trong khung trắng dùng nền sọc chéo
   P1 · Banner ngày · Rùa biển      #e6ebf3/#f4f6fa như wireframe)
   1200×320                        nhãn 12/600 ink-700, kích thước 12 ink-500
   public/placeholders/p01-…png    đường dẫn file 12 ink-500 (chỉ hiện ở chế độ dev)
└ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  bo theo vị trí (18–28)
```

- Component nhận `code`, `label`, `size`, `src?`. Nếu file thật tồn tại thì hiện ảnh. Nếu không thì hiện khung nhãn.
- Có `alt` mô tả. Ảnh trang trí thì `alt=""`.

### 3.13 Avatar

- Chữ cái đầu của **tên gọi** (tiếng Việt, tên đứng cuối), ví dụ "Nguyễn Minh Khang" → "K". Có thể dùng 2 chữ "MK".
- Nền avatar-1…6 chọn cố định theo mã HS. Chữ ink-900 600.
- Kích thước: 28 (bảng), 36 (sidebar), 56 (ô điểm danh), 96 (hồ sơ).
- Không dùng ảnh thật của trẻ trong dữ liệu mẫu.

### 3.14 Thanh tiến độ và vòng điểm danh

- Thanh: cao 8, bo full, track `track`, fill brand-600. Có nhãn chữ kèm số ("28/36", "72%"). Có `role="progressbar"` và aria-valuenow.
- Vòng điểm danh: SVG đường kính 84, nét 10, fill brand-600 theo tỉ lệ có mặt, phần còn lại `track`. Giữa vòng ghi "34/36" 16/800.

### 3.15 Ô học sinh trong Điểm danh (Attendance tile)

```
┌───────────────────┐  bo 18, cao 80, vùng bấm = cả ô
│ 01  (K)  [✓]      │  STT caption ink-500 · avatar 32 · icon trạng thái góc phải
│ Minh Khang        │  tên gọi + tên đệm 14/700 (1–2 dòng)
│ Nguyễn            │  họ 12 ink-500
└───────────────────┘
Có mặt:        nền trắng, viền line-200, icon check success-700, nhãn ẩn (mặc định, ít gây chú ý)
Vắng có phép:  nền warning-50, viền 2px warning-700, icon file-text + chữ "Có phép"
Vắng không phép: nền danger-50, viền 2px danger-700, icon x + chữ "Không phép"
```

- Bấm để đổi vòng: Có mặt → Có phép → Không phép → Có mặt.
- `role="button"`, `aria-pressed` không phù hợp ở đây, nên dùng `aria-label="Nguyễn Minh Khang, có mặt. Bấm để đổi"`.
- Bàn phím: Tab tới ô, Space/Enter để đổi. Phím tắt **P**, **K**, **C** để đặt thẳng trạng thái Có phép / Không phép / Có mặt.
- Nút `[ellipsis]` 32px (vùng bấm 44) ở góc dưới phải chỉ hiện khi ô đang vắng → popover "Lý do": (Ốm) (Việc gia đình) (Khác…) + ô ghi chú. Không bắt buộc.

---

## 4. Cấu hình đánh giá tập trung (Sổ theo dõi kết quả)

Người dùng **chưa chắc** cách đánh giá (quyết định 9). Vì vậy:
- Toàn bộ cột, mức, kỳ, môn có kiểm tra, thang điểm, nhóm phẩm chất/năng lực **đọc từ một file cấu hình duy nhất**, ví dụ `src/config/assessment/tt27-tt89-lop5.json`.
- Giao diện **không chứa** tên mức hay tên kỳ viết cứng.
- Đổi quy định = sửa hoặc thay file cấu hình. Không phải sửa màn hình.

### 4.1 Những gì giao diện đọc từ cấu hình

| Khối cấu hình | Giao diện dùng để |
|---|---|
| `meta` (tên bộ quy tắc, nguồn văn bản, khối áp dụng, "tạm thời") | dòng phụ đề "Theo TT27 (sửa đổi bởi TT89/2026) · bản tạm" + nút (i) xem nguồn |
| `periods[]` (id, nhãn, học kỳ) | các nút chọn kỳ, các cột ở chế độ "Cả năm" |
| `subjectLevels[]` (mã, nhãn, `tone`) | segmented control, chip mức, thanh thống kê, nhãn chú thích |
| `qualityLevels[]` (mã, nhãn, `tone`) | ô bấm-để-đổi ở tab Phẩm chất / Năng lực |
| `subjects[]` (id, tên, nhóm, `tests: [periodId…]`) | dropdown môn. Cột "Điểm KTĐK" chỉ hiện khi kỳ đang chọn nằm trong `tests` |
| `score` (min, max, step, integerOnly) | kiểm tra ô điểm, câu báo lỗi ("số nguyên từ {min} đến {max}") |
| `qualities[]`, `competencyGroups[]` (tên nhóm, các mục) | tab Phẩm chất, NL chung, NL đặc thù và các cột trong tab |
| `warnings[]` (ví dụ: thiếu điểm KTĐK ở kỳ có kiểm tra) | thẻ "Cần bổ sung" |
| `yearEnd` (các mức tổng kết cuối năm, nếu có) | cột "Tổng kết" ở kỳ Cuối năm (để sau, cần kiểm tra văn bản gốc) |

**Màu không gắn với mã mức mà gắn với `tone`**: `positive` (success), `standard` (sky), `support` (warning), `none` (muted). Nếu sau này đổi thành 4 mức thì chỉ cần gán tone, giao diện tự tô màu. Nếu có hơn 3 tone thì thêm `tone: "excellent"` → violet.

### 4.2 Cấu hình tạm cho lớp 5 (để web-developer tạo file, nội dung cần kiểm tra lại theo văn bản gốc trước M3)

```jsonc
{
  "id": "tt27-tt89-lop5",
  "meta": { "label": "Theo TT27/2020 (sửa đổi bởi TT89/2026)", "grade": 5, "provisional": true,
            "sourceNote": "Tạm theo spec mục 9.2 — cần đối chiếu nguyên văn." },
  "periods": [
    { "id": "gk1", "label": "Giữa HK1", "short": "GK1", "semester": 1 },
    { "id": "ck1", "label": "Cuối HK1", "short": "CK1", "semester": 1 },
    { "id": "gk2", "label": "Giữa HK2", "short": "GK2", "semester": 2 },
    { "id": "cn",  "label": "Cuối năm", "short": "CN",  "semester": 2 }
  ],
  "subjectLevels": [
    { "code": "T", "label": "Hoàn thành tốt",   "tone": "positive" },
    { "code": "H", "label": "Hoàn thành",       "tone": "standard" },
    { "code": "C", "label": "Chưa hoàn thành",  "tone": "support" }
  ],
  "qualityLevels": [
    { "code": "T", "label": "Tốt",          "tone": "positive" },
    { "code": "Đ", "label": "Đạt",          "tone": "standard" },
    { "code": "C", "label": "Cần cố gắng",  "tone": "support" }
  ],
  "score": { "min": 0, "max": 10, "step": 1, "integerOnly": true },
  "subjects": [
    { "id": "tieng-viet", "name": "Tiếng Việt",            "tests": ["gk1","ck1","gk2","cn"] },
    { "id": "toan",       "name": "Toán",                  "tests": ["gk1","ck1","gk2","cn"] },
    { "id": "ngoai-ngu-1","name": "Ngoại ngữ 1",           "tests": ["ck1","cn"] },
    { "id": "ls-dl",      "name": "Lịch sử và Địa lí",     "tests": ["ck1","cn"] },
    { "id": "khoa-hoc",   "name": "Khoa học",              "tests": ["ck1","cn"] },
    { "id": "tin-cn",     "name": "Tin học và Công nghệ",  "tests": ["ck1","cn"] },
    { "id": "dao-duc",    "name": "Đạo đức",               "tests": [] },
    { "id": "gdtc",       "name": "Giáo dục thể chất",     "tests": [] },
    { "id": "am-nhac",    "name": "Âm nhạc",               "tests": [] },
    { "id": "mi-thuat",   "name": "Mĩ thuật",              "tests": [] },
    { "id": "hdtn",       "name": "Hoạt động trải nghiệm", "tests": [] }
  ],
  "qualities": { "label": "Phẩm chất chủ yếu",
    "items": ["Yêu nước","Nhân ái","Chăm chỉ","Trung thực","Trách nhiệm"] },
  "competencyGroups": [
    { "id": "nl-chung", "label": "Năng lực chung",
      "items": ["Tự chủ và tự học","Giao tiếp và hợp tác","Giải quyết vấn đề và sáng tạo"] },
    { "id": "nl-dac-thu", "label": "Năng lực đặc thù",
      "items": ["Ngôn ngữ","Tính toán","Khoa học","Công nghệ","Tin học","Thẩm mĩ","Thể chất"] }
  ],
  "warnings": [ { "type": "missingTestScore" }, { "type": "missingLevel" } ]
}
```

- Mỗi bản ghi kết quả lưu kèm `configId` để sau này đổi cấu hình không làm hỏng dữ liệu cũ.
- Nếu cấu hình mới bỏ một mức mà dữ liệu cũ còn dùng, ô đó hiện chip xám "Mức cũ: …" và cho chọn lại.
- Cài đặt > Đánh giá: hiện tên bộ cấu hình đang dùng và nhãn "bản tạm". Chưa cho giáo viên tự sửa trong app (để sau, nếu cần).

---

## 5. Luồng người dùng chính

### Luồng 0: Lần đầu mở app
```
/login (giao diện ngày hoặc đêm theo giờ) → nhập tài khoản demo → [Đăng nhập]
  → Trang chủ + băng tím "Bạn đang xem dữ liệu mẫu (lớp 5A hư cấu). [Bắt đầu lớp thật] [x]"
  → (khi muốn) Cài đặt → "Xoá dữ liệu mẫu / Bắt đầu lớp thật" → gợi ý sao lưu trước → xác nhận → Lớp học (trống) → [+ Thêm lớp]
```

### Luồng 1: Mỗi sáng: tổng quan → điểm danh (mục tiêu dưới 1 phút)
```
Trang chủ (thẻ Điểm danh: "Chưa điểm danh", banner: [Điểm danh lớp 5A →])
  → /lop/5a/diem-danh: 36 ô, tất cả mặc định Có mặt
  → chạm 2 ô (1 Có phép, 1 Không phép) — mỗi lần chạm đổi ngay, không mở hộp thoại
  → [Lưu điểm danh] (thanh dưới bám dính)
  → toast "Đã lưu · 34/36 có mặt" [Hoàn tác], thanh dưới đổi thành "Đã lưu lúc 07:32 · [Về Trang chủ]"
  → Trang chủ: vòng 34/36, Có phép 1, Không phép 1, thẻ "Có mặt hôm nay" = 34
```
Ước lượng thời gian: mở màn 2s, xác định và chạm 2 em khoảng 10s, lưu 1s. Vẫn dưới 1 phút dù có 6–8 em vắng.

### Luồng 2: Tìm học sinh → thêm nhận xét → liên hệ phụ huynh
```
Topbar: gõ "khang" (không dấu cũng được) → chọn "Nguyễn Minh Khang · 5A"
  → /hoc-sinh/5a-014 → cột phải "Nhận xét": [+ Thêm nhận xét]
  → form mở ngay trong thẻ: ngày (mặc định hôm nay) + ô nội dung + chip gợi ý → [Lưu]
  → nhận xét mới lên đầu danh sách, toast "Đã thêm nhận xét"
  → (tuỳ chọn) [Nhắn phụ huynh ▾] → "Mở Zalo" / "Gọi 09xx…214" (mở app ngoài, app không tự gửi tin)
```

### Luồng 3: Nhập kết quả đánh giá một môn (M3)
```
Sidebar "Sổ điểm" → Sổ theo dõi kết quả · Lớp 5A
  → tab [Môn học] → Môn [Toán ▾] → Kỳ [Cuối HK1] → [Nhập kết quả]
  → mỗi dòng: chọn T/H/C (chuột, hoặc phím T/H/C) → Tab → điểm KTĐK (0–10) → Tab → nhận xét nhanh → Enter xuống dòng
  → lưu tự động từng ô ("Đã lưu trên máy · 08:15")
  → thẻ Thống kê cập nhật ngay. Thẻ "Cần bổ sung": "2 em chưa có điểm KTĐK" → [Xem 2 em] lọc bảng
  → [Xong]
```

### Luồng 4: Quản lý lớp và học sinh
```
Lớp học → chọn thẻ 5A → bảng HS → chip [Cần quan tâm] → bấm dòng → Hồ sơ
Lớp học → [+ Thêm lớp] → modal → lớp mới xuất hiện ngay, được chọn sẵn
Bảng HS → [+ Thêm học sinh] → modal → dòng mới được tô sáng 2s
Bảng HS → [ellipsis] → Xoá → hộp xác nhận (focus ở Huỷ) → toast [Hoàn tác]
```

### Luồng 5: Sao lưu / khôi phục
```
Cài đặt → Dữ liệu → [Sao lưu] → tải file "sprout-saoluu-2026-12-02.json" → "Lần sao lưu gần nhất: hôm nay 16:05"
Cài đặt → [Khôi phục] → chọn file → modal xem trước ("1 lớp · 36 HS · 412 bản điểm danh · sao lưu 01/12/2026")
  → cảnh báo "Thay thế toàn bộ dữ liệu hiện tại trên máy này" → [Khôi phục] → tải lại dữ liệu → toast
```

---

## 6. Khung app (App shell) ở 1280×800

```
┌──────────────────────┬──────────────────────────────────────────────────────────────────────────────┐
│ [mầm] Sprout         │ [search] Tìm học sinh, giáo án, học liệu… · Search      (Học kỳ 1 · 2026–2027 ▾) ([bell] 3 thông báo) │
│ Dạy·Kết nối·Theo dõi │                                                                              │
│                      │  ┌ băng dữ liệu mẫu (chỉ khi đang dùng dữ liệu mẫu) ─────────────────────┐  │
│▌Trang chủ  · Home    │  │ [info] Bạn đang xem dữ liệu mẫu (lớp 5A hư cấu). [Bắt đầu lớp thật] [x] │  │
│ Lớp học    · Classes │  └─────────────────────────────────────────────────────────────────────────┘  │
│ Giáo án    (Sắp có)  │                                                                              │
│ Sổ điểm    (Sắp có)  │                     VÙNG NỘI DUNG (padding 24×28, gap 18)                    │
│ Thư viện   (Sắp có)  │                                                                              │
│ Lịch dạy   (Sắp có)  │                                                                              │
│ Bài tập    (Sắp có)  │                                                                              │
│ Phụ huynh  (Sắp có)  │                                                                              │
│ Báo cáo    (Sắp có)  │                                                                              │
│                      │                                                                              │
│ [Mẹo hôm nay · Tip]  │                                                                              │
│ [(LA) Cô Lan Anh  ⚙] │                                                                              │
└──────────────────────┴──────────────────────────────────────────────────────────────────────────────┘
  220px                  1060px
```
(Băng dữ liệu mẫu: nền violet-50, chữ violet-700 14, cao 44, bo 14. Đã tắt bằng [x] thì không hiện lại trong phiên, nhưng vẫn còn nhắc trong Cài đặt.)

---

## 7. Wireframe từng màn hình (M1–M2, chi tiết)

### 7.1 Đăng nhập `/login`: 2 giao diện ngày/đêm + liquid glass

Bố cục giữ theo mockup (minh hoạ bên trái, form bên phải). Thay đổi: **cảnh nền phủ toàn màn hình**, và form nằm trong **thẻ kính** nổi trên cảnh (xem lệch L14). Ở cả 2 chế độ, logo và nút chính đều dùng màu thương hiệu xanh lá: ngày dùng `brand-600` trên kính trắng, đêm dùng `leaf-300` trên kính xanh tối.

**Ban ngày (06:00–17:59): rùa biển, đại dương**
```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ NỀN TOÀN MÀN: --sp-login-day (xanh đại dương: đậm ở trên trái → nhạt ở dưới phải)              │
│ + tia sáng chéo, bong bóng (CSS, nhẹ). Tạm thời có thể dùng morning.jpg làm nền (xem ghi chú) │
│                                                       [sun-moon Tự động | sun Ngày | moon Đêm]│
│                                                                                              │
│   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐           ╔══════════════════════════════════╗             │
│     P4a · Linh vật rùa biển                ║ THẺ KÍNH (sp-glass, rộng 420, bo 24, padding 36) ║
│     + lớp học dưới nước                    ║ [mầm] Sprout  ← lockup P5a cao 40  ║             │
│     800×800 (khung 420×420)                ║                                   ║             │
│   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘           ║ Chào buổi sáng!   ← 14 glass-text-2 ║            │
│                                           ║ Đăng nhập          ← Nunito 28/800 ║             │
│   Mỗi ngày dạy học nhẹ nhàng hơn            ║ Sign in to your teacher account   ║             │
│   ← 30/800 trắng, đổ bóng chữ nhẹ           ║                                   ║             │
│   Soạn bài, điểm danh, kết nối phụ huynh     ║ Email hoặc mã giáo viên           ║             │
│   trong một nơi.  ← 16 trắng .92             ║ [ lananh@truong.edu.vn          ] ║             │
│                                           ║ Mật khẩu · Password               ║             │
│                                           ║ [ ••••••••••            [eye]   ] ║             │
│                                           ║ [□] Ghi nhớ đăng nhập   Quên mật khẩu? (Sắp có)║   │
│                                           ║ [        Đăng nhập →             ] ║ ← 48, brand-600│
│                                           ║ [ Đăng nhập bằng tài khoản trường ] (Sắp có, mờ)║  │
│                                           ║ ───────────────────────────────── ║             │
│                                           ║ [info] Bản dùng thử: đăng nhập không gửi dữ liệu ║  │
│                                           ║ đi đâu. Tài khoản demo: demo@sprout.vn / sprout ║  │
│                                           ║ [Điền tài khoản demo]   ← ghost   ║             │
│                                           ╚══════════════════════════════════╝             │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```
- Chữ trên cảnh (khẩu hiệu bên trái) màu trắng, đặt trên vùng đại dương đậm. Thêm lớp phủ `linear-gradient(90deg, rgba(10,30,90,.45), transparent 60%)` sau chữ để đảm bảo ≥ 4.5:1.
- Linh vật lơ lửng nhẹ (translateY ±6px, chu kỳ 6s). Tắt khi reduced-motion.

**Ban đêm (18:00–05:59): đom đóm**
```
┌──────────────────────────────────────────────────────────────────────────────────────────────┐
│ NỀN: --sp-login-night (xanh lá rất tối, quầng sáng ở giữa) + lá cây mờ + đốm sáng bay chậm     │
│ (8–12 chấm leaf-300, blur 2px, nhấp nháy 3–5s; tắt khi reduced-motion)                        │
│                                                       [sun-moon Tự động | sun Ngày | moon Đêm]│
│   ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐               ╔══════════════════════════════════╗             │
│     P4b · Linh vật đom đóm                  ║ [mầm] Sprout ← lockup đảo màu P5b ║             │
│     phát sáng · 800×800                     ║  (tạm: PNG gốc trên viên trắng)   ║             │
│   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘               ║ THẺ KÍNH đêm: tint xanh lá tối .70–.74, ║         │
│                                           ║ viền sáng ánh xanh non (leaf-300) ║             │
│                                           ║ Chào buổi tối!   ← mist-200       ║             │
│   Mỗi ngày dạy học                          ║ Đăng nhập        ← trắng Nunito 28/800 ║         │
│   nhẹ nhàng hơn   ← "nhẹ nhàng hơn" leaf-300 ║ ô nhập nền tối, chữ trắng          ║            │
│   Soạn bài buổi tối cũng nhẹ nhàng.           ║ [   Đăng nhập →   ] nền leaf-300, chữ brand-800 ║ │
│   ← mist-200                                ║ link "Quên mật khẩu?" leaf-200    ║             │
│                                           ╚══════════════════════════════════╝             │
└──────────────────────────────────────────────────────────────────────────────────────────────┘
```

**Về ảnh tạm `morning.jpg` / `afternoon.jpg`**:
- Có thể dùng làm nền tạm (`object-fit: cover`, `object-position` để con rùa/đom đóm nằm ở nửa trái). Nhưng hai ảnh này **có sẵn chữ tiếng Anh và tên thương hiệu khác** ("AquaLife", "Discover. Experience. Protect.", "Lumo", "Lights up your work."), lại có menu giả.
- Khi dùng tạm phải: phủ blur 6–8px + lớp phủ màu 35–45%, và đặt thẻ kính đè lên vùng chữ.
- **Không dùng hai ảnh này cho bản deploy công khai**: giấy phép chưa rõ, và nội dung là landing page của thương hiệu khác.
- Ghi chú này áp dụng cho các file P4a/P4b ở mục 12.

**Trạng thái màn đăng nhập:**
- Sai tài khoản: dưới tiêu đề hiện hộp nền danger-50: "Email/mã giáo viên hoặc mật khẩu chưa đúng. Cô/thầy kiểm tra lại giúp nhé." Focus về ô email.
- Bật Caps Lock: gợi ý dưới ô mật khẩu "Đang bật Caps Lock".
- Đang đăng nhập: nút hiện "Đang đăng nhập…" + spinner.
- "Quên mật khẩu?" / "Tài khoản trường": tooltip "Sắp có ở bản sau".
- ≤ 1023px: ẩn minh hoạ lớn, linh vật thu nhỏ 160px đặt trên thẻ kính. Thẻ kính căn giữa, rộng `min(420px, 100% - 32px)`.

### 7.2 Trang chủ `/`

```
┌ sidebar ┬─────────────────────────────────────────────────────────────────────────────────────────┐
│         │ topbar                                                                                  │
│         ├──────────────────────────────────────────────────────────────┬──────────────────────────┤
│         │ ┌ BANNER (190) ─────────────────────────────────────────────┐ │ ┌ Điểm danh · Attendance ┐│
│         │ │ Chào buổi sáng,                              ┌───────────┐ │ │ │ ( 34/36 )  Có phép: 1   ││
│         │ │ Cô Lan Anh!                                  │ P3 · Linh │ │ │ │  vòng 84   Không phép: 1││
│         │ │ Hôm nay lớp 5A có 4 tiết · 4 periods today    │ vật · 400 │ │ │ │ Đã lưu lúc 07:32        ││
│         │ │ [Điểm danh lớp 5A →]                          │ ×400      │ │ │ │ [Điểm danh nhanh]  soft ││
│         │ └──────────────────────────────────────────────└───────────┘┘ │ └─────────────────────────┘│
│         │ ┌Học sinh──┐┌Có mặt hôm nay┐┌Bài chờ chấm┐┌Cần quan tâm┐       │ ┌ Phụ huynh · Parents (Mẫu)┐│
│         │ │ 36       ││ 34           ││ 18 (Mẫu)   ││ 3          │       │ │ (TH) Chị Thu Hà          ││
│         │ │ 3 lớp·104││ 94%          ││ 3 bài      ││ xem →      │       │ │   Con bị sốt, xin cho…   ││
│         │ └──────────┘└──────────────┘└────────────┘└────────────┘       │ │ (QB) Anh Quốc Bảo …      ││
│         │ ┌ Lịch dạy hôm nay · Today ── Xem tất cả ┐┌ Bài tập cần chấm (Mẫu)┐│ │ (MP) Chị Mai Phương …    ││
│         │ │ 07:30 ▌Toán · Luyện tập chung   Đang dạy││ Phiếu Toán tuần 11 28/36││ └─────────────────────────┘│
│         │ │        Lớp 5A · Phòng 201               ││ ████████░░ 78%          ││ ┌ Trò chơi lớp học (Mẫu)─┐│
│         │ │ 08:10  Tiếng Việt · Đọc                 ││ Bài viết Tập làm văn    ││ │ P11 · 320×200           ││
│         │ │ 09:00  Khoa học                         ││ █████░░░░░ 53%          ││ │ Đố vui phân số          ││
│         │ │        Lớp 5B · Phòng 203               ││ Luyện đọc tuần 10 33/36 ││ │ Toán 5 · 15 phút        ││
│         │ │ 09:40  Sinh hoạt lớp                    ││ █████████░ 92%          ││ │ [Bắt đầu chơi] (Sắp có) ││
│         │ │ (chiều) 14:00 Mĩ thuật · CĐ3 Gia đình    ││ [+ Giao bài tập mới](Sắp có)│└─────────────────────────┘│
│         │ └─────────────────────────────────────────┘└─────────────────────────┘│                          │
└─────────┴──────────────────────────────────────────────────────────────┴──────────────────────────┘
          cột chính co giãn (~736)                                          cột phải 250
```
- Dòng lịch: bo 14, nền tint theo môn (mục 8.1). Tiết đang diễn ra có viền trái 4px brand-600 + chip "Đang dạy". Tiết đã qua có opacity .6.
- Thẻ "Điểm danh" khi **chưa điểm danh**: vòng xám "—/36", chữ "Chưa điểm danh hôm nay", nút chuyển thành **primary** "Điểm danh nhanh".
- Thẻ nội dung mẫu tĩnh gắn chip "Mẫu". Nút chưa có chức năng có nhãn "Sắp có" (nhất quán, không dẫn tới trang lỗi).
- Bấm thẻ "Cần quan tâm" → `/lop/5a?loc=can-quan-tam`.
- Ngày nghỉ (Thứ 7, Chủ nhật) hoặc không có tiết: thẻ lịch hiện trạng thái rỗng "Hôm nay không có tiết dạy. Nghỉ ngơi nhé!". Banner đổi câu phụ.

### 7.3 Lớp học của tôi `/lop` và Danh sách HS `/lop/[maLop]`

Một bố cục dùng cho cả 2 đường dẫn (đúng như mockup gộp thẻ lớp và bảng HS). `/lop` tự chọn lớp chủ nhiệm. `/lop/[maLop]` chọn lớp tương ứng.

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Lớp học của tôi                                                          [+ Thêm lớp]     │
│ My classes · 3 lớp, 104 học sinh                                                          │
│ ┌ thẻ 5A (đang chọn: viền 2px brand-600) ┐┌ thẻ 5B ──────────────┐┌ thẻ 5C ──────────────┐│
│ │ Khối 5 · GV chủ nhiệm          [ellipsis]││ Khối 5 · Dạy Khoa học ││ Khối 5 · Dạy Khoa học ││
│ │ 5A                       ← 24/800       ││ 5B                    ││ 5C                    ││
│ │ 36 học sinh · Có mặt 34/36              ││ 35 học sinh · —       ││ 33 học sinh · —       ││
│ │ ████████████░░░░ Tiến độ chương trình 72%││ ███████████░░ 68%     ││ ██████████░░░ 65%     ││
│ └─────────────────────────────────────────┘└───────────────────────┘└───────────────────────┘│
│ ┌ Lớp 5A · Danh sách học sinh ───────────────────────────────────────────────────────────┐ │
│ │ (Tất cả 36) (Cần quan tâm 3) (Tổ ▾)   [search lọc trong lớp]   [Điểm danh] [+ Thêm học sinh]│ │
│ │ STT  Họ tên · Name           Đi học (T12)   Kết quả gần nhất (GK1)   Bài tập   Trạng thái     │ │
│ │ 01   (K) Nguyễn Minh Khang   Vắng 0         (T 4)(H 2)(C 0)          10/10     (Ổn định)  […]│ │
│ │ 02   (N) Trần Bảo Ngọc       Vắng 0         (T 6)(H 0)(C 0)          10/10     (Ổn định)  […]│ │
│ │ 03   (H) Lê Gia Hân          Vắng 1 · P     (T 3)(H 3)(C 0)          8/10      (Ổn định)  […]│ │
│ │ 04   (A) Phạm Đức Anh        Vắng 3 · 1K    (T 1)(H 4)(C 1)          6/10   (flag Cần quan tâm)│ │
│ │ …    (cuộn trong thẻ, tiêu đề cột bám dính)                                                    │ │
│ └──────────────────────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Đi học**: số buổi vắng trong tháng hiện tại, kèm chi tiết P/K. Đạt ngưỡng (mặc định ≥ 3, chỉnh ở Cài đặt) thì chữ warning-700.
- **Kết quả gần nhất**: đếm số môn ở từng mức của kỳ gần nhất đã có dữ liệu, chip theo tone. Trước M3 (chưa có dữ liệu) hiện "—" và tooltip "Có ở Sổ theo dõi kết quả".
- **Bài tập**: dữ liệu mẫu (M5+ mới có thật).
- **Trạng thái**:
  - (Ổn định): nền surface-muted, chữ ink-700.
  - (flag Cần quan tâm): nền warning-50, chữ warning-700. Hover hiện lý do: "Vắng 3 buổi trong tháng" / "Có môn Chưa hoàn thành" / "GV gắn cờ".
- **Menu dòng `[…]`**: Mở hồ sơ · Sửa thông tin · Gắn cờ / Bỏ cờ cần quan tâm · Xoá học sinh.
- **Chip "Tổ ▾"**: popover chọn Tổ 1 / 2 / 3 / 4.
- **Bộ lọc** lưu trên URL (`?loc=can-quan-tam&to=2`) để quay lại vẫn giữ.
- **Rỗng**:
  - Chưa có lớp: P13 + "Chưa có lớp nào" + "Thêm lớp đầu tiên để bắt đầu điểm danh và theo dõi học sinh." + [+ Thêm lớp].
  - Lớp chưa có học sinh: "Lớp 5B chưa có học sinh" + [+ Thêm học sinh] + "(Sắp có) Nhập từ Excel".
  - Lọc ra rỗng: "Không có em nào cần quan tâm. Tuyệt vời!" (không có P13, chỉ dòng chữ + icon `circle-check` success).
- **Modal "Thêm lớp"**:
  - Tên lớp* (vd 5B).
  - Khối* (segmented 1–5, mặc định 5. Chọn khối khác hiện gợi ý "Chưa có dữ liệu chương trình cho khối này").
  - Năm học* (2026–2027 ▾).
  - Vai trò* (segmented: Chủ nhiệm / Dạy môn → hiện dropdown chọn môn).
  - [Huỷ] [Thêm lớp].
- **Modal "Thêm/Sửa học sinh"**:
  - Họ và tên*, Ngày sinh (dd/mm/yyyy), Giới tính (Nam/Nữ), Tổ (1–4).
  - Nhóm "Phụ huynh": Họ tên, Quan hệ (Mẹ/Bố/Ông/Bà/Khác), Số điện thoại, [□] Số Zalo giống số điện thoại.
  - Ghi chú nhỏ: "Chỉ nhập thông tin cần thiết. Dữ liệu chỉ nằm trên máy này." Mã HS tự sinh (5A-037).
- **Xác nhận xoá**:
  - Tiêu đề "Xoá học sinh Phạm Đức Anh?".
  - Nội dung "Điểm danh, nhận xét và kết quả đánh giá của em này cũng bị xoá khỏi máy. Cô/thầy vẫn có thể hoàn tác trong 10 giây."
  - [Huỷ] (focus) [Xoá học sinh] (danger).

### 7.4 Hồ sơ học sinh `/hoc-sinh/[maHS]`

```
┌──────────────────────────────────────────────────────────────────────┬──────────────────────────┐
│ ‹ Lớp 5A / Nguyễn Minh Khang                       [‹ Em trước] [Em sau ›] │                          │
│ ┌ thẻ hồ sơ (bo 22, padding 20) ──────────────────────────────────────┐ │ ┌ Nhận xét · Comments ───┐│
│ │ ┌──────┐ Nguyễn Minh Khang            ← 26/800     [Nhắn phụ huynh ▾]│ │ │ [+ Thêm nhận xét] soft  ││
│ │ │ P6 · │ Lớp 5A · Mã HS 5A-014 · Sinh 12/05/2015   [Xuất báo cáo] (Sắp có)│ │ (form mở khi bấm:      ││
│ │ │ (K)  │ (Chăm chỉ x)(Cần luyện đọc x)(+ Thêm thẻ)  [ellipsis]       │ │ │  Ngày [02/12/2026]       ││
│ │ │ 96   │ (flag Cần quan tâm) ← chỉ hiện khi có                      │ │ │  [ nội dung…          ]  ││
│ │ └──────┘                                                          │ │ │  (Tiến bộ)(Tích cực)     ││
│ └───────────────────────────────────────────────────────────────────┘ │ │  (Cần nhắc nhở)          ││
│ ┌Toán────────┐┌Tiếng Việt──┐┌Ngoại ngữ 1─┐┌Phẩm chất–Năng lực┐          │ │  [Huỷ] [Lưu])            ││
│ │ (T) Hoàn   ││ (H) Hoàn   ││ (T) Hoàn   ││ Tốt                │          │ │ ┌ 28/11 ───────────────┐ ││
│ │ thành tốt  ││ thành      ││ thành tốt  ││ PC 5/5 Tốt ·        │          │ │ │ Hoàn thành tốt phiếu │ ││
│ │ KTĐK GK1: 9││ KTĐK GK1: 7││ —          ││ NL 8/10 Tốt         │          │ │ │ Toán, giải toán…     │ ││
│ │ Giữa HK1   ││ Cần luyện  ││ Phát âm tốt││ Tích cực trong nhóm │          │ │ └──────────────────────┘ ││
│ └────────────┘└────────────┘└────────────┘└─────────────────────┘          │ │ 14/11 Đọc còn chậm…      ││
│ ┌ Tiến bộ theo tháng · Progress ───── (Đi học | Kết quả) ─────────────┐ │ │ 02/11 Tích cực giúp bạn…  ││
│ │ Đi học (%)                                                        │ │ │ [Xem tất cả (12)]         ││
│ │ 100 ┤ ▇▇   ▇▇   ▇▇   ▇▇                                           │ │ └──────────────────────────┘│
│ │     ┤ ▇▇   ▇▇   ▇▇   ▇▇   ░░   ░░   ░░ ...  (tháng chưa tới: viền đứt)│ │ ┌ Phụ huynh · Guardian ──┐│
│ │     └─T9───T10──T11──T12──T1───T2───T3──T4──T5                     │ │ │ Chị Phạm Thu Hà (Mẹ)     ││
│ │ Tab "Kết quả": dải 4 kỳ GK1·CK1·GK2·CN, mỗi môn một hàng chip T/H/C │ │ │ 09xx xxx 214 [eye]        ││
│ └───────────────────────────────────────────────────────────────────┘ │ │ [phone Gọi] [message Zalo]││
└──────────────────────────────────────────────────────────────────────┴──────────────────────────┘
                                                                           cột phải 300
```
- **[Nhắn phụ huynh ▾]**: menu "Mở Zalo" (`https://zalo.me/<sđt>`) và "Gọi điện" (`tel:`). Chưa có số → nút disabled + tooltip "Chưa có số điện thoại phụ huynh" + link "Thêm số".
- **[ellipsis]**: Sửa thông tin · Gắn/bỏ cờ cần quan tâm · Xoá học sinh.
- **Thẻ môn**: Toán, Tiếng Việt, Ngoại ngữ 1 lấy mức của **kỳ gần nhất có dữ liệu**, kèm điểm KTĐK nếu có, và trích một dòng nhận xét nhanh. Danh sách thẻ đọc từ cấu hình (mục 4). Ba môn chính hiện mặc định, có thể đổi trong Cài đặt.
- **Rỗng**:
  - Chưa có đánh giá (trước M3): thẻ hiện "—", "Chưa có đánh giá" và chip "Có ở Sổ theo dõi (M3)".
  - Chưa có nhận xét: "Chưa có nhận xét nào. Một câu ngắn mỗi tuần là đủ." + [+ Thêm nhận xét].
  - Biểu đồ chưa có dữ liệu: khung trống với dòng "Chưa có dữ liệu điểm danh tháng này". **Không vẽ trục rỗng gây hiểu nhầm.**
- **Số điện thoại** mặc định che 4 số giữa. [eye] hiện số đầy đủ trong 30 giây rồi tự che lại.
- **Nhận xét**: mỗi thẻ có [pencil] và [trash-2] khi hover. Xoá nhận xét có hoàn tác bằng toast, không cần modal.

### 7.5 Điểm danh nhanh `/lop/[maLop]/diem-danh` (màn mới)

Mục tiêu: thấy đủ 36 ô **không cần cuộn** ở 1280×800 và iPad ngang (1180×820, sidebar rail). Hoàn tất dưới 1 phút.

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ ‹ Lớp 5A   Điểm danh · Attendance            [‹]  Thứ Tư, 02/12/2026 ▾  [›]  (Hôm nay)     │
│ Mặc định tất cả có mặt. Chạm vào em vắng để đổi: Có mặt → Có phép → Không phép.               │
│ ([✓] Có mặt 34) ([file-text] Có phép 1) ([x] Không phép 1)    Sắp xếp: [STT | Tổ]  [Đặt lại: tất cả có mặt]│
│ ┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐┌──────┐                                               │
│ │01 (K)✓││02 (N)✓││03 (H)P││04 (A)K││05 (M)✓││06 (H)✓│   lưới 6 cột (≥1280), ô cao 80, gap 10   │
│ │Minh  ││Bảo   ││Gia Hân││Đức Anh││Thảo My││Quang ││   ô P: nền warning-50, viền warning-700  │
│ │Khang ││Ngọc  ││Lê  […]││Phạm […]││Hoàng ││Huy   ││   ô K: nền danger-50,  viền danger-700   │
│ └──────┘└──────┘└──────┘└──────┘└──────┘└──────┘                                               │
│  … 6 hàng × 6 ô = 36 ô                                                                       │
├──────────────────────────────────────────────────────────────────────────────────────────┤
│ THANH DƯỚI BÁM DÍNH (nền trắng, shadow-raised, cao 72):                                        │
│ Chưa lưu · đã đổi 2 em                                     [Huỷ thay đổi]  [  Lưu điểm danh  ] │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Sau khi lưu**: thanh dưới hiện "[circle-check] Đã lưu lúc 07:32 · 34/36 có mặt" + [Về Trang chủ]. Sửa tiếp thì quay về trạng thái "Chưa lưu".
- **Ngày khác**: chọn bằng ‹ › hoặc lịch. Ngày đã có bản ghi thì tải lại và ghi "Đang sửa điểm danh ngày 01/12". Ngày tương lai bị chặn.
- **Rời trang khi chưa lưu**: hộp thoại "Lưu điểm danh trước khi rời đi?" [Không lưu] [Lưu].
- **Thứ 7 / Chủ nhật**: thông báo "Hôm nay là Chủ nhật. Cô/thầy vẫn muốn điểm danh?" [Có] (không chặn).
- **Lớp chưa có học sinh**: trạng thái rỗng + [+ Thêm học sinh].
- **Lỗi lưu**: toast lỗi "Chưa lưu được điểm danh. Dữ liệu vẫn còn trên màn hình, cô/thầy bấm Lưu lại nhé." [Thử lại].
- **Sắp xếp theo Tổ**: chèn tiêu đề nhóm "Tổ 1 (9 em)".
- **Truy cập bàn phím**: phím mũi tên để di chuyển giữa các ô, P/K/C để đặt trạng thái, Ctrl+S để lưu.

### 7.6 Cài đặt `/cai-dat` (màn mới)

```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Cài đặt · Settings                                                                        │
│ ┌ Mục lục (200) ┐ ┌ nội dung (thẻ trắng, mỗi nhóm một thẻ) ───────────────────────────────┐ │
│ │▌Dữ liệu       │ │ DỮ LIỆU                                                                │ │
│ │ Hồ sơ GV      │ │ ┌ hộp info (brand-150) ──────────────────────────────────────────────┐│ │
│ │ Năm học       │ │ │ [info] Dữ liệu chỉ nằm trên máy này. Hãy sao lưu thường xuyên.     ││ │
│ │ Đánh giá      │ │ │ Lần sao lưu gần nhất: 9 ngày trước (23/11/2026)  ← warning nếu > 7 ngày││ │
│ │ Giao diện     │ │ └────────────────────────────────────────────────────────────────────┘│ │
│ │ Giới thiệu    │ │ [download Sao lưu]  ← primary     [upload Khôi phục từ file]  ← outline │ │
│ └───────────────┘ │ Dung lượng đang dùng: 1,2 MB                                           │ │
│                   │ ── Vùng cần cẩn thận (viền danger-50) ──────────────────────────────── │ │
│                   │ Xoá dữ liệu mẫu / Bắt đầu lớp thật                                      │ │
│                   │ Xoá lớp 5A mẫu và 36 học sinh hư cấu. Hồ sơ giáo viên được giữ lại.      │ │
│                   │ [trash-2 Xoá dữ liệu mẫu]  ← danger outline                             │ │
│                   │                                                                        │ │
│                   │ HỒ SƠ GIÁO VIÊN: Xưng hô [Cô | Thầy] · Tên gọi [Lan Anh] · Lớp chủ nhiệm [5A ▾] · Ảnh (P7)│ │
│                   │ NĂM HỌC: Năm học [2026–2027] · Học kỳ hiện tại [HK1 ▾] · Ngày bắt đầu tuần 1 [07/09/2026]│ │
│                   │          · Giờ các tiết (sáng/chiều) · Ngưỡng "Cần quan tâm": vắng ≥ [3] buổi/tháng │ │
│                   │ ĐÁNH GIÁ: Bộ quy tắc: "Theo TT27/2020 (sửa đổi bởi TT89/2026)" (bản tạm) [i xem chi tiết]│ │
│                   │ GIAO DIỆN: Banner chào [Theo giờ | Luôn ban ngày] · Trang đăng nhập [Tự động | Ngày | Đêm]│ │
│                   │ GIỚI THIỆU: phiên bản, quyền riêng tư ("Không gửi dữ liệu ra ngoài, không theo dõi"),  │ │
│                   │          danh sách giấy phép (Be Vietnam Pro, Nunito – OFL; Lucide – ISC)                 │ │
│                   └────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Sao lưu**: tải ngay file `sprout-saoluu-YYYY-MM-DD.json`. Toast "Đã tạo file sao lưu. Nên cất file vào Google Drive hoặc USB."
- **Khôi phục** (modal 640):
  1. Chọn file (kéo thả được).
  2. Đọc và hiện xem trước: "Sao lưu ngày 01/12/2026 · 1 lớp · 36 học sinh · 412 bản điểm danh · 58 nhận xét".
  3. Cảnh báo warning-50: "Toàn bộ dữ liệu hiện tại trên máy này sẽ được thay bằng dữ liệu trong file." + gợi ý [Sao lưu dữ liệu hiện tại trước].
  4. [Huỷ] [Khôi phục].
  - File sai: "File này không phải file sao lưu của Sprout, hoặc đã bị hỏng." [Chọn file khác].
  - File từ phiên bản mới hơn: "File được tạo từ phiên bản Sprout mới hơn. Hãy cập nhật app."
- **Xoá dữ liệu mẫu** (modal): "Xoá dữ liệu mẫu?" + [□] "Tôi đã sao lưu hoặc không cần dữ liệu mẫu nữa" (phải tick mới bật nút). [Huỷ] [Xoá dữ liệu mẫu]. Xong thì chuyển tới Lớp học (trạng thái rỗng).
- **Nhắc sao lưu**: nếu quá 7 ngày chưa sao lưu, thêm 1 nhắc việc trong chuông thông báo. Không hiện popup chặn màn hình.

### 7.7 Trang "Sắp có" (dùng chung cho mục nav chưa làm)
Thẻ trắng giữa vùng nội dung: placeholder P13, tiêu đề "Sổ điểm đang được làm", câu "Mục này sẽ có ở bản sau (M3). Hiện cô/thầy có thể ghi nhận xét trong Hồ sơ học sinh.", nút [Về Trang chủ].

---

## 8. Các màn sau (M3–M6, mô tả gọn)

### 8.0 Sổ theo dõi kết quả `/so-diem` (M3): thiết kế lại

Nhãn sidebar vẫn là **"Sổ điểm · Gradebook"** (giáo viên quen gọi). Tiêu đề màn hình là **"Sổ theo dõi kết quả"**.

**Chế độ "Theo kỳ" (mặc định, để nhập liệu):**
```
┌──────────────────────────────────────────────────────────────────────────────────────────┐
│ Sổ theo dõi kết quả · Lớp 5A                                   [Theo kỳ | Cả năm] [Nhập kết quả]│
│ Assessment record · Học kỳ 1 · 2026–2027 · Theo TT27 (sửa đổi bởi TT89/2026) · bản tạm [info]  │
│ [ Môn học | Phẩm chất | NL chung | NL đặc thù ]   ← tab, đọc từ cấu hình                       │
│ Môn (Toán ▾)  Kỳ [Giữa HK1 | ▌Cuối HK1 | Giữa HK2 | Cuối năm]  (file-pen Có KTĐK · thang 10)  (Lọc: Tất cả ▾)│
│ ┌──────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ STT  Họ tên               Mức đạt                       Điểm KTĐK   Nhận xét nhanh       │ │
│ │ 01   Nguyễn Minh Khang    [▌T Hoàn thành tốt][H][C]      [ 9 ]       [Giải toán nhanh, …] │ │
│ │ 02   Trần Bảo Ngọc        [▌T][H][C]                     [10 ]       [Trình bày đẹp      ] │ │
│ │ 03   Lê Gia Hân           [T][▌H Hoàn thành][C]          [ 7 ]       [                   ] │ │
│ │ 04   Phạm Đức Anh         [T][H][▌C Chưa hoàn thành]     [ 4 ]       [Cần ôn phân số     ] │ │
│ │ 05   Hoàng Thảo My        [T][H][C]  ← chưa chọn          [   ] (!)   [                   ] │ │
│ │ …                                                                                        │ │
│ └──────────────────────────────────────────────────────────────────────────────────────┘ │
│ ┌ Thống kê · Lớp 5A · Toán · Cuối HK1 ───────────┐ ┌ Cần bổ sung ─────────────────────────┐ │
│ │ (T) Hoàn thành tốt 14 · (H) Hoàn thành 19      │ │ [triangle-alert] 4 học sinh chưa có   │ │
│ │ (C) Chưa hoàn thành 1 · Chưa đánh giá 2         │ │ điểm KTĐK cuối HK1 môn Toán.          │ │
│ │ [███████████████|██████████████████|█|░░] 36 em  │ │ 2 học sinh chưa có mức đạt.           │ │
│ │ Điểm KTĐK: 9–10: 12 · 7–8: 15 · 5–6: 6 · <5: 1   │ │ [Xem 4 em]  ← lọc bảng                 │ │
│ └────────────────────────────────────────────────┘ └────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```
- **Chế độ xem** (mặc định, tránh bấm nhầm): ô mức là chip, ô điểm là số, nhận xét là chữ.
- **Chế độ nhập** ([Nhập kết quả] → nút đổi thành [Xong]): segmented T/H/C 44px mỗi nút, ô điểm, ô nhận xét.
  - **Lưu tự động từng ô** vào IndexedDB. Đầu bảng ghi "Đã lưu trên máy · 08:15".
  - Phím: T/H/C để đặt mức, Tab sang ô tiếp, Enter xuống dòng.
  - Nhận xét nhanh có chip gợi ý (thư viện câu do GV tự lưu).
- **Cột "Điểm KTĐK" chỉ hiện khi** kỳ đang chọn nằm trong `subject.tests` (mục 4). Ví dụ: chọn Khoa học + Giữa HK1 thì cột ẩn, thay bằng dòng ghi chú "Khoa học không có bài kiểm tra giữa kỳ".
- **Kiểm tra điểm**: số nguyên min–max lấy từ cấu hình. Nhập "8,5" hoặc "11" → viền lỗi + "Điểm bài kiểm tra là số nguyên từ 0 đến 10". Không lưu giá trị sai.
- Ô thiếu (kỳ có KTĐK mà chưa có điểm, hoặc chưa có mức) có dấu (!) warning-700. Thẻ "Cần bổ sung" đếm các ô này.
- **Tab Phẩm chất**: cột = 5 phẩm chất (từ cấu hình) + Nhận xét. Mỗi ô là nút **bấm-để-đổi** 44×44: — → T → Đ → C → —. Có hàng "Đặt cả cột" ở đầu bảng (menu: Đặt T/Đ/C cho các em **chưa có** mức). Thao tác này phải xác nhận, và không ghi đè ô đã có.
- **Tab NL chung** (3 cột) và **NL đặc thù** (7 cột): như tab Phẩm chất. Tách 2 tab để tiêu đề cột đủ chỗ ghi đầy đủ, không viết tắt.
- **Chế độ "Cả năm"** (chỉ xem, giống mockup gốc nhiều cột):
  ```
  STT  Họ tên             Giữa HK1   Cuối HK1   Giữa HK2   Cuối năm   Nhận xét nhanh
  01   Nguyễn Minh Khang  (T)·9      (T)·9      —          —          Giải toán nhanh…
  ```
  Cột nào có KTĐK thì tiêu đề có icon `file-pen`. Bấm ô → chuyển sang "Theo kỳ" của kỳ đó.
- Kỳ chưa tới (ví dụ Giữa HK2 khi đang tháng 12): vẫn chọn được, có ghi chú mờ "Chưa đến kỳ đánh giá này". Không chặn.
- **Mobile**: nhập theo từng em. Thẻ lớn: tên + 3 nút mức to + ô điểm + nhận xét + [‹ Em trước] [Em sau ›] "5/36".
- **Rỗng**: "Chưa có kết quả Toán · Cuối HK1" + [Nhập kết quả].

### 8.1 Lịch dạy `/lich-day` (M4)
- Giữ mockup: tiêu đề "Lịch dạy · Tuần 12", phụ đề "Schedule · 30/11 – 04/12/2026", nút [‹] [Tuần này] [›].
- Lưới Thứ 2–Thứ 6 × **7 tiết**: buổi sáng Tiết 1–4 (07:30, 08:10, 09:00, 09:40), vạch ngăn "Buổi chiều", Tiết 5–7 (14:00, 14:40, 15:20). Giờ lấy từ Cài đặt.
- Ô tiết: nền tint theo môn, bo 12, tên môn 12/600, dòng phụ "Lớp 5A" (+ tên bài nếu gắn giáo án). Ô trống nền surface-sunken, hover hiện "+".
- Bảng màu môn:

| Môn | Tint / chữ |
|---|---|
| Toán | sky-200 / sky-700 |
| Tiếng Việt | violet-50 / violet-700 |
| Ngoại ngữ | success-50 / success-700 |
| Khoa học, LS&ĐL, Tin học–CN | teal-50 / teal-700 |
| Nghệ thuật, GDTC, Đạo đức | pink-50 / pink-700 |
| Sinh hoạt / HĐTN | warning-50 / warning-700 |
| Họp, việc khác | danger-50 / danger-700 |

- Bấm ô → popover sửa: môn, lớp, phòng, lặp hằng tuần [□], gắn giáo án. Tuần hiện tại có viền cột "Hôm nay".
- 768: cuộn ngang trong thẻ. 390: xem theo ngày (tab Thứ 2…Thứ 6) dạng danh sách.

### 8.2 Giáo án `/giao-an`, `/giao-an/[id]` (M5)
- **Danh sách**: lọc Môn / Tuần, mỗi dòng: Môn · Tuần · Bài · trạng thái (Nháp / Đã dạy). Nút [+ Soạn giáo án] mở bộ chọn 3 bước **Môn → Tuần → Bài** (dữ liệu từ `02-data/*.json`).
  - Cả 3 môn đã có danh sách bài (`status: "complete"`): Toán 5 (75 bài), Tiếng Việt 5 (66), Mĩ thuật 5 (32). Toán và Tiếng Việt **chưa có `objectives`** (để `[]`) → hộp "Yêu cầu cần đạt" để trống cho GV tự nhập. Vẫn giữ lựa chọn nhập tên bài thủ công cho môn/khối chưa có dữ liệu.
- **Soạn**: giữ bố cục 3 cột của mockup.
  - Trái 200: "Cấu trúc bài" (Mục tiêu, Chuẩn bị, Khởi động, Khám phá, Luyện tập, Vận dụng, Đánh giá). Mục đang xem nền brand-200.
  - Giữa: đầu trang "Mĩ thuật 5 · Tuần 12 · CĐ3 Gia đình · Vận dụng", tiêu đề 24/800, [Lưu nháp] (outline) [Xuất giáo án] (Sắp có). Hộp "Yêu cầu cần đạt · Objectives" (surface-sunken). Các hoạt động dạng thẻ (số phút | tên | mô tả, kéo để đổi thứ tự). [+ Thêm hoạt động] nét đứt.
  - **Bộ đếm thời lượng** bám dính đầu cột giữa: "Tổng 32/35 phút" có thanh tiến độ. Vượt 35 thì chuyển warning: "Vượt 5 phút so với một tiết 35 phút".
  - Phải 230: "Học liệu gợi ý" (thẻ có ảnh P8–P10), thẻ gradient tím "Giao bài tập từ giáo án" [Tạo bài tập].
- Tự lưu nháp mỗi 10 giây, có dòng "Đã lưu nháp 08:42".

### 8.3 Thư viện học liệu `/hoc-lieu` (M6)
- Giữ mockup: tiêu đề "Thư viện học liệu", phụ đề "Resource library · Slide, phiếu bài tập, trò chơi", [+ Tải lên].
- Chip lọc: (Tất cả) (Slide) (Phiếu bài tập) (Trò chơi) (Video) (Môn ▾ — danh sách môn lớp 5) (Tuần ▾).
- Lưới 4 cột (1280), 3 (1024), 2 (768), 1–2 (390). Thẻ bo 18: ảnh xem trước 16:9 (P8/P9/P10 theo loại), tên 13/700, "Loại · Môn".
- Modal "Thêm học liệu": tab [Dán link] (khuyến nghị, Google Drive/YouTube) | [Tải file] (tối đa 5 MB, lưu trên máy). Trường: tên, loại, môn, tuần.
- Rỗng: P13 + "Chưa có học liệu. Dán link Google Drive để dùng lại sau." [+ Thêm học liệu].

---

## 9. Câu chữ cho trạng thái (microcopy)

Giọng văn: thân thiện, ngắn, xưng "cô/thầy" khi cần (dùng xưng hô trong Cài đặt). Không trách lỗi. Nói rõ việc nên làm tiếp.

| Tình huống | Câu |
|---|---|
| Rỗng: lớp | Chưa có lớp nào. Thêm lớp đầu tiên để bắt đầu nhé. |
| Rỗng: nhận xét | Chưa có nhận xét nào. Một câu ngắn mỗi tuần là đủ. |
| Rỗng: lọc Cần quan tâm | Không có em nào cần quan tâm. Tuyệt vời! |
| Rỗng: tìm kiếm | Không thấy học sinh nào khớp với "…". Thử gõ tên gọi. |
| Rỗng: lịch hôm nay | Hôm nay không có tiết dạy. Nghỉ ngơi nhé! |
| Lỗi đọc dữ liệu | Không đọc được dữ liệu trên máy này. Cô/thầy thử tải lại trang, hoặc khôi phục từ file sao lưu. [Thử lại] [Khôi phục] |
| Lỗi lưu | Chưa lưu được. Dữ liệu vẫn còn trên màn hình, cô/thầy bấm Lưu lại nhé. |
| Lỗi điểm | Điểm bài kiểm tra là số nguyên từ 0 đến 10. |
| Thành công | Đã lưu điểm danh 02/12 · 34/36 có mặt. / Đã thêm nhận xét. / Đã sao lưu. |
| Thiếu dữ liệu đánh giá | 4 học sinh chưa có điểm KTĐK cuối HK1 môn Toán. |
| Sắp có | Mục này sẽ có ở bản sau. |

---

## 10. Responsive

| Breakpoint | Sidebar | Topbar | Bố cục nội dung |
|---|---|---|---|
| **≥ 1280** (laptop) | Đầy đủ 220px, có thẻ Mẹo + thẻ GV | Như mockup | Trang chủ 2 cột (chính + 250). Hồ sơ 2 cột (chính + 300). Điểm danh lưới 6 cột |
| **1024–1279** (laptop nhỏ, iPad ngang) | **Rail 72px**: chỉ icon + tooltip. Mục đang chọn là ô 48×48 nền brand-200. Nút `panel-left-open` mở sidebar đầy đủ dạng **lớp phủ** (overlay, không đẩy nội dung). Ẩn thẻ Mẹo. Thẻ GV thành avatar 40px ở đáy rail | Tìm kiếm co giãn, "HK1 ▾", chuông chỉ có icon | Trang chủ vẫn 2 cột (cột phải 250). Điểm danh 6 cột. Hồ sơ 2 cột (cột phải 280) |
| **768–1023** (iPad dọc) | Rail 72px như trên | Như trên | Trang chủ **1 cột**: banner → 4 thẻ thống kê (lưới 2×2) → Điểm danh + Lịch dạy (2 cột) → Bài tập + Phụ huynh (2 cột) → Trò chơi. Thẻ lớp cuộn ngang. Bảng HS ẩn cột "Bài tập". Hồ sơ 1 cột (cột phải xuống dưới). Điểm danh **4 cột**, cuộn, tóm tắt và thanh Lưu bám dính |
| **< 768** (điện thoại, 390) | **Ẩn sidebar.** Thanh tab dưới cố định 64px + safe-area: `Trang chủ` · `Lớp học` · **`Điểm danh`** (nút tròn nổi 56px, brand-600) · `Sổ điểm` · `Thêm` (bottom sheet chứa Lịch dạy, Giáo án, Thư viện, Bài tập, Phụ huynh, Báo cáo, Cài đặt, Đăng xuất) | Cao 56: logo "L" 32px · tiêu đề màn · [search] (bấm thì ô tìm mở toàn chiều ngang) · [bell]. Chọn học kỳ chuyển vào sheet "Thêm" | Mọi thứ 1 cột. Banner cao 150, linh vật 96px. Thẻ thống kê lưới 2×2. Bảng → danh sách thẻ. Điểm danh **3 cột** (ô ~110×84). Sổ theo dõi nhập theo từng em. Modal → bottom sheet |

Wireframe điện thoại (390×844):

```
Trang chủ                     Điểm danh                     Danh sách HS
┌──────────────────────┐      ┌──────────────────────┐      ┌──────────────────────┐
│[mầm] Trang chủ [⌕][bell]│      │‹ Điểm danh · 5A       │      │‹ Lớp 5A        [⌕][+] │
│┌ banner 150 ────────┐│      │‹ T4, 02/12/2026 ›      │      │(Tất cả)(Cần QT 3)(Tổ▾)│
││Chào buổi sáng,  P3 ││      │(✓34)(P 1)(K 1)         │      │┌────────────────────┐│
││Cô Lan Anh!     96px││      │┌─────┐┌─────┐┌─────┐  │      ││(K) Nguyễn Minh Khang││
││[Điểm danh 5A →]    ││      ││01 ✓ ││02 ✓ ││03 P │  │      ││   Vắng 0 · (Ổn định) ›││
│└────────────────────┘│      ││Minh ││Bảo  ││Gia  │  │      │├────────────────────┤│
│┌Học sinh┐┌Có mặt───┐│      ││Khang││Ngọc ││Hân  │  │      ││(A) Phạm Đức Anh      ││
││ 36     ││ 34/36   ││      │└─────┘└─────┘└─────┘  │      ││ Vắng 3 · (Cần QT) ›  ││
│└────────┘└─────────┘│      │ … 12 hàng × 3 ô        │      │└────────────────────┘│
│┌Chờ chấm┐┌Cần QT───┐│      │┌──────────────────────┐│      │                      │
││ 18     ││ 3       ││      ││Chưa lưu · 2 em        ││      │                      │
│└────────┘└─────────┘│      ││[  Lưu điểm danh  ]    ││      │                      │
│ Lịch dạy hôm nay …   │      │└──────────────────────┘│      │                      │
├──────────────────────┤      ├──────────────────────┤      ├──────────────────────┤
│Trang chủ Lớp (●) Sổ Thêm│    │ (thanh tab ẩn ở màn  │      │Trang chủ Lớp (●) Sổ Thêm│
└──────────────────────┘      │  điểm danh để rộng)   │      └──────────────────────┘
```
(Ở màn điểm danh trên điện thoại, thanh Lưu thay chỗ thanh tab để không có 2 thanh dưới chồng nhau.)

---

## 11. Điểm lệch so với wireframe/mockup gốc (người dùng duyệt)

| # | Mockup gốc | Thiết kế mới | Lý do |
|---|---|---|---|
| L1 | Màn "Sổ điểm · Gradebook", cột **Miệng / 15 phút / 45 phút / Giữa kỳ / Cuối kỳ**, thống kê **Giỏi/Khá/Đạt/Cần cố gắng**, cảnh báo "chưa có điểm 45 phút" | Màn **"Sổ theo dõi kết quả"**. Theo kỳ: chọn môn + kỳ (Giữa HK1/Cuối HK1/Giữa HK2/Cuối năm). Cột **Mức đạt T/H/C** + **Điểm KTĐK** (chỉ khi môn/kỳ có kiểm tra) + Nhận xét nhanh. Tab Phẩm chất / NL chung / NL đặc thù (Tốt/Đạt/Cần cố gắng). Thống kê theo 3 mức. Cảnh báo "chưa có điểm KTĐK". Chế độ "Cả năm" giữ dáng nhiều cột như mockup. Nhãn sidebar vẫn "Sổ điểm" | Quyết định 6 và spec 9.2: tiểu học không dùng điểm thường xuyên dạng số và xếp loại Giỏi/Khá |
| L2 | Cột/mức viết cứng | Mọi cột, mức, kỳ, môn có KTĐK, thang điểm **đọc từ một file cấu hình** (mục 4). Màu gắn theo `tone` | Quyết định 9: người dùng chưa chắc quy định, cần dễ đổi |
| L3 | "Điểm TB" ở thẻ lớp ("TB 8,4"), bảng HS, thẻ môn trong hồ sơ ("9,0", "7,5") | Bỏ điểm trung bình. Thẻ lớp hiện "Có mặt 34/36". Bảng HS hiện "Kết quả gần nhất" (số môn T/H/C). Thẻ môn hiện mức + điểm KTĐK gần nhất | Tiểu học không tính điểm trung bình môn |
| L4 | Trạng thái HS: Tốt / Khá / Cần quan tâm | **Ổn định / Cần quan tâm** (có cờ, hover xem lý do) | "Tốt/Khá" dễ bị hiểu là xếp loại. Spec US-04 định nghĩa rõ "Cần quan tâm" |
| L5 | Lớp 3A, Toán 3, "Bảng nhân 7", "Tự nhiên XH", mã 3A-014, sinh 2018, "GV chủ nhiệm 3A" | Lớp **5A** (5B, 5C), môn lớp 5, mã 5A-014, sinh 2015, ví dụ giáo án lấy từ Mĩ thuật 5 (lúc thiết kế chỉ môn này có dữ liệu; nay cả Toán 5, Tiếng Việt 5 đã có) | Quyết định 5 và 8: lớp 5 |
| L6 | Thẻ thống kê thứ 4 "Tin nhắn mới: 5" | **"Cần quan tâm: 3"**. Số lớp hiện ở dòng phụ thẻ Học sinh ("3 lớp · 104") | MVP không có tin nhắn (không có tài khoản phụ huynh). Spec yêu cầu có số lớp |
| L7 | Nút banner "Tiếp tục soạn bài →" | Nút **theo ngữ cảnh**: "Điểm danh lớp 5A →" khi chưa điểm danh, "Xem lịch dạy hôm nay →" khi đã điểm danh, "Tiếp tục soạn bài →" từ M5 | Giáo án chưa có ở MVP. Việc đầu ngày là điểm danh |
| L8 | Sidebar 9 mục, không có Cài đặt. Spec US-01 có mục "Học sinh", gọi "Thư viện" là "Học liệu" | Giữ **9 mục và thứ tự của mockup**. Mục chưa làm có nhãn "Sắp có". Thêm **Cài đặt** qua nút bánh răng ở thẻ GV (như ảnh template-1). **Không thêm** mục "Học sinh" (đã có trong Lớp học + tìm kiếm). Giữ tên "Thư viện" | Bám mockup. Bớt một tầng trùng lặp. Bài tập/Phụ huynh/Báo cáo chưa có trong sitemap MVP. **Đã chốt** bỏ mục "Học sinh" (spec QĐ 12) |
| L9 | Chữ 10–11px (phụ đề EN ở nav, slogan, ghi chú), chữ bảng 13px | Tối thiểu **12px**. Bảng/danh sách **14px**. Ô nhập 16px | Dễ đọc trên laptop/tablet ở khoảng cách xa. Tránh iOS tự phóng to khi gõ |
| L10 | Chữ xanh `#0a6cff` trên nền xanh nhạt (nav đang chọn, nút phụ, link). Tag cam `#b45f06`. Placeholder `#7a8aa3`/`#8a97ab`. Viền ô nhập `#d5e3f5` | Chữ xanh lá nhỏ dùng `brand-700 #186a3b` (không dùng `brand-600` trên nền tint). `#a85a05` cho chữ cam. `#64748b` cho placeholder. `#7f90aa` cho viền ô nhập | Các cặp gốc **không đạt WCAG AA** (3.74, 4.00, 4.10, 4.09, 3.51:1). Viền ô nhập dưới 3:1 |
| L11 | Nút cao khoảng 36–40px | Nút và vùng bấm **≥ 44px** | Dùng ngón tay trên máy tính bảng khi điểm danh trong lớp |
| L12 | Không có màn Điểm danh (chỉ có thẻ ở Trang chủ) | Thêm màn **Điểm danh nhanh** (lưới ô bấm-để-đổi, thanh Lưu bám dính) | US-07, mục tiêu 36 em dưới 1 phút |
| L13 | Không có màn Cài đặt / dữ liệu | Thêm **Cài đặt** (sao lưu, khôi phục, xoá dữ liệu mẫu, năm học, ngưỡng, giao diện, cấu hình đánh giá) + **băng "Dữ liệu mẫu"** | US-14, quyết định 13 |
| L14 | Đăng nhập: minh hoạ bên trái trên gradient xanh nhạt, form trên nền phẳng `#f7fbff` | **Cảnh nền toàn màn hình** đổi theo giờ (ngày: đại dương + rùa biển; đêm: đom đóm), form nằm trong **thẻ kính liquid glass**. Thêm công tắc Tự động/Ngày/Đêm, gợi ý tài khoản demo, nhãn "Sắp có" cho "Quên mật khẩu" và "Tài khoản trường" | Quyết định 10. US-13 (đăng nhập giả lập) |
| L15 | Banner chào chỉ có một kiểu gradient xanh nhạt | Hai giao diện theo giờ: **ngày** (gradient mockup + rùa biển P1) và **đêm** (xanh lá tối + đom đóm P2). Dùng glass-lite khi có ảnh nền. Mốc 06:00/18:00 giống trang đăng nhập | Spec US-01 + quyết định 10. Lưu ý: spec mục 10 gọi P2 là "buổi chiều". Ở đây đổi thành **ban đêm** cho khớp trang đăng nhập (**đã chốt**, spec QĐ 12) |
| L16 | Lịch dạy 5 tiết/ngày, giờ 7:30–11:20 | **7 tiết** (sáng 4 + chiều 3), tiết 35 phút, giờ chỉnh trong Cài đặt. Thêm 2 màu môn (teal, hồng) | Tiểu học học 2 buổi/ngày, lớp 5 khoảng 32 tiết/tuần không vừa 25 ô |
| L17 | `/lop` gộp thẻ lớp + bảng HS. Bộ lọc chỉ có "Tổ 1" | Giữ bố cục gộp, dùng cho cả `/lop` và `/lop/[maLop]`. "Tổ ▾" chọn tổ 1–4. Thêm [Điểm danh] và [+ Thêm học sinh] trên bảng. Thêm menu thao tác từng dòng | Sitemap tách 2 đường dẫn. US-04 cần thêm/sửa/xoá |
| L18 | Cột bảng HS: Điểm danh (%), Điểm TB, Bài tập, Trạng thái | **Đi học (số buổi vắng trong tháng, P/K)**, **Kết quả gần nhất**, Bài tập (mẫu), Trạng thái | Spec US-04. Số buổi vắng hữu ích hơn % |
| L19 | Hồ sơ: thẻ "Rèn luyện: Tốt". Biểu đồ T8–T1. SĐT "09xx xxx 214" | Thẻ **"Phẩm chất – Năng lực"**. Biểu đồ theo năm học **T9–T5**, có 2 tab Đi học/Kết quả. Số điện thoại che mặc định, có nút hiện tạm. Thêm nút Gọi/Zalo, ‹ Em trước / Em sau ›, "+ Thêm thẻ", menu sửa/xoá. "Xuất báo cáo" gắn "Sắp có" (M2b) | TT27 dùng phẩm chất/năng lực. Năm học bắt đầu tháng 9. Quyền riêng tư khi chiếu màn hình |
| L20 | Thẻ Phụ huynh, Trò chơi lớp học, Bài tập cần chấm có nội dung như thật | Giữ nguyên vị trí và nội dung (đổi sang lớp 5), gắn chip **"Mẫu"**. Nút chưa chạy gắn "Sắp có" | Spec mục 5: thẻ chưa có chức năng hiện nội dung mẫu tĩnh. Không để giáo viên tưởng là dữ liệu thật |
| L21 | Chip "3 thông báo" | Giữ chip, nội dung là **nhắc việc tạo trên máy** (chưa điểm danh, chưa sao lưu, thiếu điểm) | Không có nguồn thông báo bên ngoài ở MVP |
| L22 | Ô vuông viền làm icon trong nav | Icon Lucide cụ thể (mục 2.6) | Mockup để chỗ trống cho icon |
| L23 | Thẻ "Mẹo hôm nay" luôn hiện | Ẩn ở màn < 1280 hoặc chiều cao < 760 | Nhường chỗ cho điều hướng trên máy nhỏ |
| L24 | Giáo án: chỉ có nhãn số phút từng hoạt động | Thêm **bộ đếm tổng phút**, cảnh báo khi vượt 35 phút. Chọn bài theo Môn → Tuần → Bài từ dữ liệu SGK | US-10 |
| L25 | Thư viện: chip "Toán", ví dụ môn lớp 3 | Chip "Môn ▾" và "Tuần ▾" theo môn lớp 5. Modal thêm có 2 cách (dán link / tải file ≤ 5 MB) | US-12, giới hạn lưu trên máy |
| L26 | Tên "Lớp Vui", logo ô vuông "L" xanh dương, slogan "Dạy · Kết nối · Theo dõi" | Tên **Sprout**, logo mầm cây (lockup ở sidebar và thẻ đăng nhập, biểu tượng mầm ở rail/favicon). Slogan **"Grow every lesson"** | Spec QĐ 11 (tên, logo) và QĐ 12 (slogan, **đã chốt**) |
| L27 | Màu thương hiệu xanh dương `#0a6cff`, nền app xanh dương nhạt, bóng ánh xanh dương | Màu thương hiệu **xanh lá Sprout** (thang `brand` 50–900 + `leaf`). Nút chính `#1f7d47`. Nền app tông lá rất nhạt. Xanh dương giữ làm màu phụ `sky`: banner ngày (trời/biển), mức "Hoàn thành", môn Toán, thông tin | Quyết định 11. Lá logo `#2a9a5a` chỉ đạt 3.58:1 với chữ trắng, nên nút dùng bản đậm hơn `#1f7d47` (5.14:1) |
| L28 | Chỉ dùng Be Vietnam Pro | Tiêu đề lớn (lời chào, h1, số thống kê, tiêu đề đăng nhập) dùng **Nunito** 800–900. Chữ thân vẫn Be Vietnam Pro | Hợp với chữ tròn đậm của logo. Giữ Be Vietnam Pro để bảng dữ liệu dễ đọc |
| L29 | Đăng nhập ban đêm (bản thiết kế trước) dùng xanh bạc hà `#86efac` | Dùng `leaf-300 #a3d96b` (lá non logo) cho nút và ánh đom đóm, `leaf-200` cho link | Đồng bộ thương hiệu |

---

## 12. Danh sách placeholder hình (cập nhật từ spec mục 10)

Thư mục: `public/placeholders/`. Giữ nguyên tên file khi thay ảnh thật.

| # | File | Vị trí | Kích thước | Ghi chú |
|---|---|---|---|---|
| P1 | `p01-banner-ngay.png` | Banner Trang chủ, ban ngày (rùa biển, đại dương) | 1200×320 | Chưa có thì dùng gradient `--sp-banner-day` + P3 |
| P2 | `p02-banner-dem.png` | Banner Trang chủ, ban đêm (đom đóm) | 1200×320 | Chưa có thì dùng `--sp-banner-night` + P3-đêm. (Spec gọi là "buổi chiều", xem L15) |
| P3 | `p03-linh-vat-ngay.png`, `p03-linh-vat-dem.png` | Linh vật góc banner | 400×400 PNG nền trong | Tách 2 phiên bản ngày/đêm |
| P4a | `p04a-dang-nhap-ngay.png` | Trang đăng nhập, ban ngày: rùa biển + lớp học dưới nước | 800×800 PNG nền trong | Nền tạm: `design/landing-page/morning.jpg` (xem cảnh báo ở 7.1) |
| P4b | `p04b-dang-nhap-dem.png` | Trang đăng nhập, ban đêm: đom đóm phát sáng | 800×800 PNG nền trong | Nền tạm: `design/landing-page/afternoon.jpg` |
| P4-bg | `p04-nen-ngay.jpg`, `p04-nen-dem.jpg` | Cảnh nền toàn màn hình trang đăng nhập (tuỳ chọn) | 1920×1080, ≤ 300 KB (WebP/AVIF) | Chưa có thì dùng gradient `--sp-login-day/night` |
| P5a | `sprout-logo.svg` | Lockup ngang màu gốc (sidebar, đăng nhập ngày) | SVG, cắt sát, tỉ lệ ≈ 3.7:1 | Hiện chỉ có `design/brand/sprout-logo.png` **232×123** → **quá nhỏ, cần SVG** (hoặc PNG ≥ 1024px nền trong) |
| P5b | `sprout-logo-dao-mau.svg` | Lockup đảo màu (đăng nhập đêm) | SVG | Chưa có. Tạm: PNG gốc trên viên trắng |
| P5c | `sprout-mam.svg` | Biểu tượng mầm vuông (rail, thanh trên điện thoại) | SVG 1:1 | Chưa có. Tạm: chữ "S" Nunito 900 trắng trên ô `brand-600` bo 12 |
| P5d | `favicon-32.png`, `apple-touch-icon-180.png`, `icon-512.png` | Favicon, icon app | 32 / 180 / 512 | Xuất từ P5c |
| P6 | (sinh tự động) | Avatar HS | 96/240 | Chữ cái đầu trên nền avatar-n |
| P7 | `p07-giao-vien.png` (tuỳ chọn) | Avatar GV | 96×96 | Mặc định là chữ cái đầu |
| P8–P10 | `p08-slide.png`, `p09-phieu-bt.png`, `p10-tro-choi.png` | Ảnh xem trước học liệu | 320×180 | |
| P11 | `p11-tro-choi-lop.png` | Thẻ Trò chơi lớp học | 320×200 | |
| P12 | `p12-meo.png` | Thẻ Mẹo hôm nay | 120×120 | |
| P13 | `p13-trong.png` | Trạng thái rỗng | 240×180 | Có thể dùng một hình cho mọi trạng thái rỗng |
| P14 | `p14-og.png` | Ảnh chia sẻ link | 1200×630 | |

---

## 13. Ghi chú bàn giao cho web-developer

1. Token ở mục 2.10 là nguồn duy nhất. Không dùng màu Tailwind mặc định (đã reset bằng `--color-*: initial`). Màu thương hiệu là xanh lá Sprout:
   - nền nút: `brand-600`
   - chữ xanh lá: `brand-700`
   - `brand-500` và `leaf-300` không dùng làm chữ trên nền sáng

   Logo đặt theo mục 2.6b. Còn chờ bản SVG.
2. Cấu hình đánh giá ở mục 4 phải là **một file**. Component Sổ theo dõi, thẻ môn trong hồ sơ, cột "Kết quả gần nhất" và thống kê đều đọc từ đó.
3. Chế độ ngày/đêm do một hook dùng chung quyết định (mốc 06:00/18:00, tự chuyển, kiểm tra lại khi `visibilitychange`). Gắn `data-daypart` lên vùng đăng nhập và banner.
4. Liquid glass chỉ dùng ở thẻ đăng nhập (đầy đủ) và khối chữ banner (bản nhẹ). Phải có fallback `@supports`, `prefers-reduced-transparency`, `forced-colors`.
5. Kiểm tra tay trước khi xong mỗi milestone:
   - Điều hướng bằng bàn phím (focus ring hiện rõ).
   - Phóng to trình duyệt 200% không vỡ bố cục.
   - Điểm danh 36 em trên iPad dưới 1 phút.
   - Trang đăng nhập chuyển cảnh khi đổi giờ máy.
6. Không nhúng Google Fonts qua CDN lúc chạy (`next/font` tự host). Không có analytics.
