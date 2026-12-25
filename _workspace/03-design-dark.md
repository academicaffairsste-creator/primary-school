# Sprout: thiết kế giao diện Tối (toàn app)

Phạm vi: khi chọn **Đêm**, hoặc **Tự động** vào 18:00–05:59 (`src/lib/daypart.ts`), TOÀN BỘ app chuyển sang tối. Tài liệu này chỉ là thiết kế, không sửa mã. Người làm tiếp: web-developer.

Căn cứ đã đọc: `src/app/globals.css`, `src/components/{shell,ui}/*`, `daypart-script.tsx`, `lib/client/prefs.ts`, `lib/subjects.ts`, `config/assessment`, `gradebook/bits.tsx`, logo `design/brand/sprout-logo.png`.

Nguyên tắc màu: nền xanh rêu rất đậm (cùng họ màu `night-900` của banner, không đen tuyền), chữ xanh-trắng ngả xám (#e8f0ec, không trắng chói), brand xanh lá giữ nguyên làm nền nút, dùng xanh lá sáng làm chữ nhấn.

---

## 1. Bảng token tối

Tỉ lệ tương phản tính bằng công thức WCAG 2.x (độ chói tương đối L, tỉ lệ = (L1+0,05)/(L2+0,05)). Độ chói đã tính: nền trang #0f1a16 = 0,0090; thẻ #17251f = 0,0160; thẻ nổi #1e3029 = 0,0255; thẻ nhạt #20352d = 0,0304.

### 1.1 Nền, thẻ, viền

| Token | Sáng (hiện có) | Tối | Ghi chú |
|---|---|---|---|
| `--sp-app-bg` (gradient nền trang) | `#eef8f0 → #f7fbf8` | `linear-gradient(160deg,#0e1a15,#13211b)` | không có đen tuyền |
| (mới) `--color-app` | `#eef8f0` | `#0f1a16` | thay hex `#eef8f0` ở topbar mobile |
| `--color-surface` (thẻ, ô nhập) | `#ffffff` | `#17251f` | |
| (mới) `--color-surface-raised` (menu, modal, toast, thanh dính) | `#ffffff` | `#1e3029` | sáng hơn thẻ để thấy tầng nổi |
| `--color-surface-alt` | `#f5faf6` | `#1b2c25` | hàng chẵn bảng |
| `--color-surface-muted` | `#eff5f1` | `#20352d` | skeleton, chip trung tính, tiêu đề bảng in |
| `--color-surface-sunken` | `#f2f8f4` | `#13211c` | |
| `--color-line-100` | `#deede3` | `#263a32` | đường kẻ trang trí |
| `--color-line-200` | `#d3e5d9` | `#33493f` | viền thẻ nút outline |
| `--color-track` (nền thanh tiến độ, vòng) | `#e2f0e6` | `#2a3f37` | |
| (mới) `--color-bar` (phần đã đầy của thanh/vòng) | `#1f7d47` (brand-600) | `#4cb87c` | brand-600 trên track tối chỉ 2,19:1; brand-500 đạt 4,53:1 |
| Lớp phủ modal `dialog::backdrop` | `rgba(15,27,51,.45)` | `rgba(0,0,0,.6)` | lớp phủ, không phải bề mặt |

### 1.2 Chữ (ink). Thang đảo: 900 sáng nhất

| Token | Sáng | Tối | Tương phản trên thẻ #17251f | Dùng cho |
|---|---|---|---|---|
| `ink-900` | `#0f1b33` | `#e8f0ec` | **13,71** (trên nền trang 15,35) | chữ chính, tiêu đề |
| `ink-650` | `#2a3a58` | `#d4e0d9` | **11,70** | |
| `ink-700` | `#34476a` | `#c3d3ca` | **10,21** | chữ phụ đậm, nút ghost |
| `ink-600` | `#44546f` | `#aebfb5` | **8,26** (trên thẻ nhạt 6,78) | chú thích, nhãn bảng |
| `ink-500` | `#5b6b84` | `#9cafa4` | **6,88** (trên thẻ nhạt 5,65) | chữ mờ, placeholder icon |
| `ink-400` | `#64748b` | `#92a69b` | **6,17** | placeholder ô nhập |
| `ink-300` | `#7f90aa` | `#6f877b` | **4,11** (≥3 cho biên/biểu tượng) | CHỈ viền ô nhập, nút chọn, đường kẻ; cấm làm chữ |

### 1.3 Brand xanh lá

| Token | Sáng | Tối | Vai trò / tương phản |
|---|---|---|---|
| `brand-50` | `#f3faf4` | `#1a2f26` | hover nhẹ |
| `brand-100` | `#e6f5e9` | `#1e382d` | hover hàng, nút ghost |
| `brand-150` | `#dcf0e1` | `#214134` | nút "soft", mục đang chọn. Chữ brand-700 trên đó **6,38** |
| `brand-200` | `#cdebd5` | `#26503f` | hover nút soft. Chữ brand-700 trên đó **5,19** |
| `brand-300` | `#a8dbb7` | `#2f6a50` | viền/điểm nhấn |
| `brand-400` | `#8cc9a0` | `#3f8f68` | viền đứt placeholder (biên ≥3:1, đã kiểm bằng mắt, cần đo lại trong ảnh chụp) |
| `brand-500` | `#2a9a5a` | `#4cb87c` | icon/chữ lớn. Trên thẻ **6,40** |
| `brand-600` | `#1f7d47` | `#1f7d47` (giữ) | nền nút chính: chữ trắng **5,14**; nền nút trên thẻ **3,09** |
| (mới) `brand-fill-hover` | `#186a3b` | `#218349` | hover nút chính (không dùng brand-700 nữa). Chữ trắng **4,77** |
| `brand-700` | `#186a3b` | `#86d4a0` | CHỮ xanh lá nhỏ, link, nút ghost. Trên thẻ **9,03**; trên thẻ nhạt 7,40 |
| `brand-800` | `#115229` | `#b2e6c4` | chữ đậm hơn |
| `brand-900` | `#0b3a1c` | `#cdf0d8` | |
| `leaf-100` | `#eef8e2` | `#243a1d` | |
| `leaf-200` | `#b9e48c` | giữ | đã là màu cho nền tối |
| `leaf-300` | `#a3d96b` | giữ | focus ring, nền nút banner đêm. Trên thẻ **9,61** |
| `sky-*`, `night-*`, `mist-200` | | `night-*`, `mist-200` giữ nguyên | đã là màu đêm |

Quy tắc quan trọng: nền nút (`fill`) và chữ nhấn (`text`) cùng tên token ở bản sáng (`-700`) nhưng ở bản tối phải KHÁC nhau. Xem mục 2.3.

### 1.4 Ngữ nghĩa (ô tint + chữ + nền nút đậm)

Mỗi nhóm có 3 token: `*-50` (nền tint), `*-700` (chữ trên tint), `*-fill` (MỚI, nền đặc có chữ trắng).

| Nhóm | `-50` sáng → tối | `-700` (chữ) sáng → tối | Chữ trên tint (tối) | `-fill` (mới, chữ trắng) | Fill: chữ trắng / so với thẻ |
|---|---|---|---|---|---|
| success | `#e3f8e8` → `#163a28` | `#17703a` → `#8fe3aa` | **8,21** | `#1d7f42` | **5,04** / 3,16 |
| `success-600` (chữ nhấn) | `#1b7a3a` → `#6fd68f` | | **8,84** trên thẻ | | |
| warning | `#fff0dc` → `#3d2b12` | `#a85a05` → `#ffc27a` | **8,53** | `#a85a05` (giữ) | **5,08** / 3,13 |
| danger | `#ffe3e3` → `#421d1d` | `#a52a2a` → `#ffa8a8` | **8,01** | `#c93c3c` | **5,01** / 3,17 |
| violet (Mẫu, che kết quả, mức Xuất sắc) | `#ede7ff` → `#2a2250` | `#4b2fb8` → `#c9bcff` | **8,40** | `#7457e8` | **4,92** / 3,23 |
| `violet-100` | `#dcd3ff` → `#3a3070` | | | | |
| `violet-600` | `#5b3fd0` → `#7457e8` | (là nền nút, KHÔNG làm chữ) | | | |
| sky (mức Đạt chuẩn, vắng có phép) | `sky-200 #dbeaff` → `#1b3557`; `sky-100 #eaf4ff` → `#172c4a`; `sky-50 #f6faff` → `#14233a`; `sky-300 #bfe0ff` → `#25477a` | `sky-700 #0752c4` → `#a5cdff`; `sky-800 #063f9a` → `#c4defe` | **7,54** | `#2f6fe0` | **4,70** / 3,38 |
| `sky-600` | `#0a6cff` → `#2f6fe0` (nền nút) | | | | |
| teal (tag, môn) | `#dff5f3` → `#12332f` | `#0f6b62` → `#86e3d8` | **9,08** | `#1a8a7e`* | *cần đo lại khi dựng |
| pink (tag, môn) | `#fde7f3` → `#3e1f33` | `#9d2a6c` → `#ffb8dc` | **9,07** | `#b33a82`* | *cần đo lại khi dựng |

Nền nút trung tính (mức "cần hỗ trợ", "chưa nhập", Vắng):
- `ink-fill` `#5f7a6c` (chữ trắng **4,68**, so với thẻ 3,40). Sáng = `ink-700 #34476a`.
- `ink-fill-weak` (mức "chưa nhập", hiện `bg-ink-500`) `#5f7384` (chữ trắng **4,92**, so với thẻ 3,23). Sáng = `ink-500`.

### 1.5 Trạng thái điểm danh (`.wd-*`, `.att-btn`, `.b-*`)

| Trạng thái | Ô tuần `.wd-*` (tối) | Nút chọn `.att-btn[aria-pressed]` (nền đặc, chữ trắng) |
|---|---|---|
| Có mặt (C) | nền success-50 `#163a28`, chữ `#8fe3aa` (8,21) | nền `success-fill #1d7f42` |
| Vắng có phép (P) | nền sky-200 `#1b3557`, chữ `#a5cdff` (7,54) | nền `sky-fill #2f6fe0` |
| Vắng không phép (K) | nền warning-50 `#3d2b12`, chữ + viền trong `#ffc27a` (8,53) | nền `warning-fill #a85a05` |
| Muộn (M) | nền violet-50 `#2a2250`, chữ `#c9bcff` (8,40) | nền `violet-fill #7457e8` |
| Vắng chung (V) | | nền `ink-fill #5f7a6c` |
| Chưa tới (`.wd-future`) | nền surface-muted `#20352d`, chữ ink-500 `#9cafa4` (5,65) | |
| Hôm nay (`.wd-today`) | viền 2px `brand-600` (3,09, đủ cho biểu tượng) | |
| Nút chưa chọn | nền surface `#17251f`, viền ink-300 `#6f877b` (4,11), chữ ink-700 `#c3d3ca` | |

Màu không là tín hiệu duy nhất: mỗi trạng thái vẫn có chữ cái (C/P/K/M) và nhãn, giữ nguyên.

### 1.6 Mức T/H/C (`SELECTED_TONE`, `BADGE_TONE`, `LEVEL_TONE_CLASS`)

| Tone | Nhãn tĩnh (tối) | Nút đang chọn (nền đặc + chữ trắng) |
|---|---|---|
| positive (T, "Hoàn thành tốt") | success-50 + chữ `#8fe3aa` (8,21) | `success-fill #1d7f42` |
| standard (H, "Hoàn thành") | sky-200 + chữ `#a5cdff` (7,54) | `sky-fill #2f6fe0` |
| support (C, "Cần cố gắng"/hỗ trợ) | surface-muted + chữ ink-900 (11,25). KHÔNG đỏ/cam (QĐ 16) | `ink-fill #5f7a6c` |
| none (chưa nhập) | surface-muted + chữ ink-600 (6,78) | `ink-fill-weak #5f7384` |
| excellent | violet-50 + chữ `#c9bcff` (8,40) | `violet-fill #7457e8` |

Lưu ý: `config/assessment/index.ts` dòng 88–94 có bản đồ lớp Tailwind thứ hai cho tone `support` là `bg-warning-50 text-warning-700` (khác `gradebook/bits.tsx` là xám). Hai nơi lệch nhau từ trước; khi dựng tối nên thống nhất một nguồn (đề xuất lấy `bits.tsx`, vì QĐ 16 cấm cam/đỏ cho mức C).

### 1.7 Badge, chip, tag, avatar

- Chip `Mẫu`, `Sắp có`, tag môn (`subjects.ts`), tag học sinh (`TAG_CLASS`): dùng cặp `*-50` / `*-700` tối ở 1.4 (tất cả ≥ 8:1).
- Badge đếm đỏ ở topbar (`bg-danger-700 text-white`): đổi sang `bg-danger-fill`.
- Chấm màu môn (`bg-*-700` trong `subjects.ts` dòng 68–85) là chấm trang trí, không mang chữ: đổi sang `-fill`, hoặc dùng bản sáng hơn (≥3:1 so với thẻ). Phải kèm nhãn chữ như hiện nay.
- Avatar (nền pastel + chữ ink-900): tối dùng nền tối vừa, chữ ink-900 sáng.

| Token | Sáng | Tối | Chữ ink-900 `#e8f0ec` |
|---|---|---|---|
| `avatar-1` | `#ffd7a8` | `#5a3f22` | 8,35 |
| `avatar-2` | `#bfe6c8` | `#25503a` | ≥ 8 |
| `avatar-3` | `#d5cdfa` | `#403a70` | 8,8 |
| `avatar-4` | `#bcdcff` | `#24497a` | 7,84 |
| `avatar-5` | `#ffc9c9` | `#6a3434` | 8,4 |
| `avatar-6` | `#f6e3a1` | `#5a5020` | 6,9 |

### 1.8 Bảng, ô nhập, menu, focus

| Thành phần | Tối |
|---|---|
| Bảng `.tbl`: tiêu đề `ink-500`, đường kẻ `line-100`, hàng chẵn `surface-alt`, hover `brand-100` | dùng token, không sửa quy tắc. Chữ ink-900 trên hàng hover `#1e382d` ≈ 12:1 |
| Ô nhập, select, textarea | nền `surface #17251f` (đề xuất nền `surface-sunken #13211c`), viền `ink-300 #6f877b` (4,35 trên nền ô), chữ ink-900, placeholder ink-400 (6,53). Focus: viền `brand-600` + vòng focus bên dưới. Lỗi: viền `danger-700` (tối `#ffa8a8`), chữ lỗi cùng màu |
| Checkbox/radio (`accent-[#1f7d47]`) | `accent-color: var(--color-brand-600)`; ô chưa chọn do trình duyệt vẽ theo `color-scheme: dark` |
| Menu `…`, modal, toast, `.sticky-bar` | nền `surface-raised #1e3029`; chữ ink-900 **11,99**; chữ ink-500 6,01 |
| Vòng focus `--sp-focus` | `0 0 0 2px #0f1a16, 0 0 0 4px #a3d96b` (leaf-300 so với thẻ 9,61, nền trang 10,8). Bản sáng giữ nguyên |
| Bóng thẻ `--shadow-card` | `0 0 0 1px rgba(255,255,255,.04), 0 6px 18px rgba(0,0,0,.35)`. Viền mờ thay cho tương phản nền (thẻ/nền chỉ ~1,5:1) |
| `--shadow-raised` | `0 0 0 1px rgba(255,255,255,.06), 0 10px 28px rgba(0,0,0,.5)` |
| `--shadow-pop` | `0 0 0 1px rgba(255,255,255,.08), 0 24px 60px rgba(0,0,0,.6)` |
| Skeleton `.sp-skeleton` | `surface-muted` (đã đủ) |
| Vùng che kết quả (`Sensitive` "•••", `MaskBanner`) | dùng token: "•••" ink-500 (6,88), băng violet-50/violet-700 (8,40). Không cần màu riêng |
| Placeholder hình `.sp-placeholder-stripes` | `repeating-linear-gradient(135deg,rgba(255,255,255,.05) 0 10px,rgba(255,255,255,.02) 10px 20px)`; viền đứt `brand-400`; bỏ `bg-white/50`, dùng `bg-surface-alt` |
| `::selection` | nền `#2f6a50`, chữ `#ffffff` không dùng; để chữ ink-900 (≈ 9:1) |
| Thanh cuộn, ô ngày, `<select>` | `color-scheme: dark` trên `html` |
| Gradient thẻ trò chơi `--sp-game-card` | `linear-gradient(140deg,#2a2552,#1f3257)`, chữ ink-900 ≥ 10:1 |
| Banner Trang chủ | đã là đêm; giữ nguyên `--sp-banner-night` |
| `theme-color` (thanh trình duyệt mobile) | `#0f1a16` khi tối (hiện `#1f7d47`) |

---

## 2. Cách triển khai kỹ thuật (Tailwind v4)

### 2.1 Cơ chế

Trong `@theme { --color-*: initial; ... }` (không có `inline`/`static`), Tailwind v4 sinh biến CSS trên `:root` và các tiện ích như `bg-brand-600` biên dịch thành `background-color: var(--color-brand-600)`. Nên chỉ cần **đổi giá trị biến trong một khối** là đổi cả app, không sửa từng component:

```css
@media screen {
  html[data-theme="dark"] {
    color-scheme: dark;
    --color-surface: #17251f;
    /* ... toàn bộ bảng mục 1 ... */
  }
}
```

Điểm mấu chốt:
1. Bọc trong `@media screen`: bản in luôn dùng token sáng mặc định, không cần ngoại lệ riêng (xem mục 3).
2. Biến `--color-white` và `--color-black` KHÔNG đổi. `text-white` trên nền đặc brand/fill vẫn trắng đúng ý. Các chỗ `bg-white/70` phải đổi sang `bg-surface/70` (Tailwind v4 dùng `color-mix` nên hoạt động với biến).
3. `body { background: var(--sp-app-bg) }` đã dùng biến, chỉ cần đổi `--sp-app-bg`.
4. `--sp-focus`, `--shadow-*`, `--sp-game-card` nằm trong cùng khối.
5. Giữ nguyên `[data-daypart]` hiện có cho banner và đăng nhập. Thêm thuộc tính MỚI `data-theme="light|dark"` trên `<html>`, tránh va chạm với `--lg-*`.

### 2.2 Gắn thuộc tính, không nháy màu

- `DaypartScript` hiện gắn `data-daypart` lên phần tử cha của thẻ `<script>` (đang ở trong `dashboard`). Cần một script **chạy trước khi vẽ**, đặt ở `<head>` của `src/app/layout.tsx`, ghi `document.documentElement.dataset.theme` từ cùng nguồn (`sprout.bannerMode` + hằng `DAY_START_HOUR`/`NIGHT_START_HOUR`). `<html>` cần `suppressHydrationWarning`.
- Một provider client nghe `useBannerMode()` và đồng hồ (`lib/client/clock.ts`, có `msUntilNextBoundary`) để đổi `data-theme` khi: bấm nút, qua mốc 18:00/06:00 lúc đang mở, đổi múi giờ/đồng hồ máy.
- Cập nhật `<meta name="theme-color">` theo chế độ.
- Đổi tên khóa/nhãn: key `sprout.bannerMode` giữ nguyên (không mất cài đặt cũ). Nhãn nút "Giao diện Trang chủ" đổi thành "Giao diện" ở `theme-toggle.tsx`, cài đặt (`settings-page.tsx`), và tooltip. Đây là đổi chữ, cần người dùng duyệt.
- `transition`: đổi chế độ chuyển 200 ms cho `background-color`, `color`, `border-color` trên `body`, thẻ; tắt khi `prefers-reduced-motion`. Không dùng transition lúc tải trang đầu.

### 2.3 Nền nút trùng tên token với chữ (rủi ro lớn nhất)

Ở bản sáng, token `-700` vừa là chữ trên nền tint vừa là nền nút đặc có chữ trắng (`bg-success-700 text-white`). Khi đảo sang tối, `-700` thành màu SÁNG (để làm chữ) nên nền nút trắng-trên-sáng sẽ mất chữ. Không có một giá trị nào thoả cả hai.

Phương án A (đề xuất, sạch): thêm token `*-fill` (mục 1.4) và đổi lớp ở các chỗ dùng nền đặc:

| Từ | Sang |
|---|---|
| `bg-success-700` / `border-success-700` (+ `text-white`) | `bg-success-fill` / `border-success-fill` |
| `bg-sky-700`, `bg-violet-700`, `bg-violet-600`, `bg-warning-700` (có chữ trắng) | `-fill` tương ứng |
| `bg-danger-700` (nút Xoá, badge đếm) | `bg-danger-fill` |
| `bg-ink-700` / `bg-ink-600` / `bg-ink-500` + chữ trắng | `bg-ink-fill` / `bg-ink-fill-weak` |
| `hover:bg-brand-700` (nút chính) | `hover:bg-brand-fill-hover` |
| `stroke-brand-600`, `bg-brand-600` của thanh/vòng tiến độ | `*-bar` |
| `bg-ink-900 text-white` (nút Đêm ở topbar) | xem mục 2.5 |

Phương án B (nhanh, tạm): trong khối dark thêm quy tắc ghi đè theo tên lớp (`html[data-theme=dark] .bg-success-700 { background-color: #1d7f42 }`...). Chạy ngay không cần sửa file, nhưng khó bảo trì và lớp mới sẽ quên. Chỉ dùng nếu cần ra bản nhanh; sau đó chuyển sang A.

Tệp chứa các lớp cần xử lý (kết quả tìm kiếm): `shell/{mask-toggle,sidebar,topbar,mobile-tabbar,theme-toggle}.tsx`, `ui/{primitives,switch}.tsx`, `search/search-page.tsx`, `dashboard/dashboard.tsx`, `lesson-plans/editor-page.tsx`, `gradebook/{bits,subject-panel,student-results}.tsx`, `lib/subjects.ts`; cộng quy tắc trong `globals.css`: `.att-row[data-st] .b-*`, `.sub-btn[aria-pressed]`, `.sp-banner-btn:hover`.

### 2.4 Chỗ có màu cố định: quy tắc cho từng loại

| Loại | Vị trí | Quy tắc |
|---|---|---|
| `#fff` trong CSS | `globals.css`: `.class-card`, `.menu`, `.sticky-bar`, `.prof-head`, `.att-btn`, `.sub-btn` | đổi sang `var(--color-surface)` (thẻ) hoặc `var(--color-surface-raised)` (menu, thanh dính) |
| `bg-white/70` | `app-shell.tsx` (sidebar, rail) | `bg-surface/70` |
| `bg-white/50`, `bg-white/5` | `library/bits.tsx`, `ui/placeholder.tsx` | `bg-surface-alt` / bỏ |
| `bg-white` | `mask-toggle.tsx`, `switch.tsx` (nền ô công tắc tắt, núm bật) | nền ô tắt: `bg-surface`; núm trắng bật: giữ trắng (nằm trên nền fill). Núm tắt `bg-ink-500` (6,88) giữ |
| `bg-[#eef8f0]/85` | `topbar.tsx` dòng 287 | `bg-app/85` |
| `border-[#b9d0ee]` | `dashboard.tsx` dòng 249 | `border-brand-400` (nên chung lệch màu xanh dương cũ, ghi chú để người dùng duyệt) |
| `accent-[#1f7d47]` | nhiều form, `ui/form.tsx` | `accent-brand-600` |
| `hover:bg-black/10` (nút xoá tag) | `profile-page.tsx`, `student-form-modal.tsx` | `hover:bg-ink-900/10` |
| `bg-white/92` (viên logo) | `ui/primitives.tsx` | xem dòng Logo |
| `rgba(15,27,51,.45)` | backdrop modal | token lớp phủ (mục 1.1) |
| Logo `sprout-logo.png` (`mix-blend-multiply`) | `SproutLogo`, `SproutMark` | PNG có nền trắng, chữ xanh đậm `#115229` nên nhân (multiply) trên nền tối sẽ biến mất. Quy tắc: ở chế độ tối luôn đặt logo trong **viên sáng** `#f2f8f4` (radius 10, padding 6/10), giống nhánh `onDark` hiện có (đổi `bg-white/92` thành `#f2f8f4`, ánh trắng chói). Logo đảo màu (P5b) là việc tuỳ chọn sau; cần người dùng cung cấp |
| Ảnh minh hoạ `/placeholders/*.png` (`placeholder.tsx`) | trang thư viện, thẻ rỗng | ảnh nền trong suốt: đặt trên `surface-alt`; ảnh có nền trắng: bọc viên sáng bo góc. KHÔNG dùng `filter: invert`. Phải xem ảnh chụp từng tệp |
| Ảnh nền đăng nhập, mascot | `login-screen.tsx` | ngoài phạm vi (xem mục 3) |
| Banner Trang chủ (`.sp-banner*`) | `globals.css` 659–693 | giữ. Nút đêm dùng `color: var(--color-brand-800)` trên `leaf-300`; khi `brand-800` đổi thành sáng sẽ hỏng, phải viết cứng `#115229` |
| `.sp-banner-name`, `-sub`, `.sp-banner` | `globals.css` | dùng `var(--color-leaf-300)`, `mist-200`, `#fff` viết cứng cho nhánh đêm; không phụ thuộc token đảo |
| Thanh tiến độ, vòng điểm danh (`AttendanceRing`, `ProgressBar`), thanh mức trong `subject-panel.tsx` dòng 223 | | track = `--color-track`; phần đầy = `--color-bar` (mục 1.1); thanh phân bố mức dùng `-fill`. Không có thư viện biểu đồ (chỉ div/SVG) |
| Biểu đồ Báo cáo | `reports-page.tsx` | theo quy tắc trên. Mỗi cột phải có nhãn/số, không dựa riêng vào màu |
| `themeColor: "#1f7d47"` | `layout.tsx` | thêm bản `#0f1a16` theo `media` hoặc cập nhật bằng script |
| SVG icon | `lucide-react` | dùng `currentColor`, tự theo chữ; không sửa |
| `.paper`, `.doc-*`, `.cover`, `.cmt`, `.scale-note`, `.answer-sheet` | `globals.css` | LUÔN sáng: xem mục 3 |
| `#333`, `#555`, `#eee` trong khối `@media print` | | giữ nguyên |

### 2.5 Nút chuyển Tự động/Ngày/Đêm

- Trạng thái "Đêm" của nút hiện là `bg-ink-900 text-white`. Khi ink-900 thành sáng, nút thành "sáng + chữ trắng". Đổi: nút ở tối dùng nền `surface-muted #20352d`, viền `line-200`, biểu tượng + chữ `leaf-300 #a3d96b` (so với nền nút: ≈ 8:1). Ở chế độ Ngày/Tự động-ngày giữ dạng hiện tại.
- Biểu tượng phản ánh chế độ đã chọn (Tự động / Mặt trời / Mặt trăng), nhãn `aria-label` cập nhật "Giao diện: Đêm. Bấm để chuyển sang Tự động."
- Ở chế độ Tự động, thêm văn bản phụ "Tự động (đang tối)" / "(đang sáng)" trong tooltip, để GV hiểu vì sao app tối.

### 2.6 Khối CSS đề xuất (khung)

```css
@media screen {
  html[data-theme="dark"] {
    color-scheme: dark;
    --sp-app-bg: linear-gradient(160deg,#0e1a15,#13211b);
    --sp-focus: 0 0 0 2px #0f1a16, 0 0 0 4px #a3d96b;
    --sp-game-card: linear-gradient(140deg,#2a2552,#1f3257);
    --shadow-card: 0 0 0 1px rgba(255,255,255,.04), 0 6px 18px rgba(0,0,0,.35);
    /* + mọi --color-* ở mục 1 */
  }
  html[data-theme="dark"] body { color: var(--color-ink-900); }
  html[data-theme="dark"] .sp-placeholder-stripes { background-image: repeating-linear-gradient(135deg, rgba(255,255,255,.05) 0 10px, rgba(255,255,255,.02) 10px 20px); }
  html[data-theme="dark"] dialog.sp-dialog::backdrop { background: rgba(0,0,0,.6); }
}
```

Token mới cần khai báo ở `@theme` (bản sáng): `app`, `surface-raised`, `bar`, `brand-fill-hover`, `success-fill`, `sky-fill`, `violet-fill`, `warning-fill`, `danger-fill`, `ink-fill`, `ink-fill-weak`, `teal-fill`, `pink-fill`. Giá trị sáng = giá trị `-700`/`-600` hiện đang dùng làm nền, nên bản sáng KHÔNG đổi hình.

---

## 3. Ngoại lệ (luôn sáng hoặc có xử lý riêng)

1. **Bản in và xem trước in**: tờ `.paper` (giáo án, đề trắc nghiệm, sổ chủ nhiệm, báo cáo HS, bản giao, đáp án, phiếu trả lời) luôn nền trắng, chữ đậm. Hai lớp bảo vệ:
   - Khối token tối nằm trong `@media screen`, nên khi in dùng token sáng.
   - Trên màn hình, `.paper` và mọi con của nó phải **khai báo lại token sáng** (một "đảo sáng"): thêm lớp `.theme-light` (hoặc đặt trực tiếp trên `.paper`) với toàn bộ biến `--color-*` bản sáng. Nếu thiếu, chữ `var(--color-ink-900)` của `.paper` sẽ thành sáng trên nền trắng `#fff` cố định. Cùng đảo áp cho `.doc-tbl`, `.cmt`, `.doc-lines`, `.doc-foot`.
   - Thanh công cụ quanh tờ giấy (nút In, chọn tuỳ chọn) theo tối; nền quanh tờ giấy dùng `surface-sunken`. Bóng tờ giấy dùng bóng sáng `--shadow-raised` bản tối để tờ nổi lên.
   - `@page` và `@media print { html, body { background:#fff !important } }` giữ nguyên.
2. **Trang đăng nhập** (`#sp-login`): có hệ màu kính riêng (`--lg-*`) và lựa chọn ngày/đêm riêng (`sprout.loginMode`), ảnh nền riêng. Thêm quy tắc `#sp-login` là đảo sáng (khai báo lại token) để không bị `data-theme` của html tác động; không áp dark cho trang này. Ảnh nền và mascot giữ nguyên.
3. **Bảng, hộp dữ liệu có màu ngữ nghĩa**: nhãn T/H/C, ô điểm danh, tag môn giữ NGUYÊN nghĩa màu (xanh = tốt, xanh dương = chuẩn, xám = cần hỗ trợ, tím = đặc biệt/mẫu, cam = không phép). Chỉ đổi độ sáng, không đổi hue; cùng ký tự/nhãn chữ đi kèm.
4. **Mức "cần hỗ trợ"** vẫn xám, KHÔNG đỏ/cam (QĐ 16), kể cả ở tối.
5. **Banner Trang chủ**: đêm giữ gradient `--sp-banner-night` và đom đóm; không đổi.
6. **Logo, ảnh minh hoạ, placeholder hình**: đặt trên viên sáng nếu ảnh không trong suốt (mục 2.4).
7. **Chế độ độ tương phản cao / `forced-colors`**: không áp token tối; để trình duyệt xử lý (đã có nhánh `forced-colors` ở login).
8. **Che kết quả khi chiếu**: không phụ thuộc màu; "•••" và băng violet đã đủ tương phản ở tối.

---

## 4. Danh sách kiểm bằng ảnh chụp khi dựng xong

Chụp ở 3 cỡ (1440, 1024 và 390 px) và ở hai chế độ (Ngày, Đêm). Với mỗi ảnh kiểm: không có vùng còn nền trắng ngoài ý muốn, chữ ≥ 4,5:1, vòng focus thấy rõ, không còn khối sáng bất thường, logo đọc được.

Route trong `src/app/(app)`:
1. `/` Trang chủ (banner, lịch hôm nay, vòng điểm danh, thẻ trò chơi, thẻ rỗng/tải/lỗi)
2. `/lop` Danh sách lớp (thẻ lớp, trạng thái rỗng)
3. `/lop/[maLop]` Danh sách học sinh (bảng, hàng chẵn, hover, menu `…`, chế độ thẻ ở mobile)
4. `/lop/[maLop]/diem-danh` (3 nút C/V/M, nút phụ P/K, thanh dính, ghi chú)
5. `/lop/[maLop]/hoc-sinh/[maHs]` Hồ sơ (đầu hồ sơ, tab, tag, hàng tháng)
6. `/lop/[maLop]/hoc-sinh/[maHs]/bao-cao` (tờ in sáng, thanh công cụ tối)
7. `/lop/[maLop]/so-chu-nhiem` (tờ in, bìa)
8. `/lop/[maLop]/nhap-xuat` (luồng nhập 4 bước, vòng số bước, băng thông báo)
9. `/lop/[maLop]/ban-giao` và `/lop/[maLop]/ban-giao/[maHs]` (nếu còn tồn tại; theo yêu cầu mới của người dùng đang loại bỏ "bàn giao lớp 6", bỏ khỏi danh sách kiểm khi đã xoá route)
10. `/giao-an`, `/giao-an/[id]` (trình soạn, thanh ngân sách tiết), `/giao-an/[id]/in`
11. `/so-diem` (mức T/H/C đủ 5 tone, nút chọn, thanh phân bố, bảng chất lượng)
12. `/lich-day` (lịch, ô tiết, chip môn, hộp thoại tiết)
13. `/hoc-lieu` (thẻ tài liệu, ảnh placeholder, chọn tài liệu)
14. `/bai-tap` (danh sách bài tập, chấm bài `grade-view`, hộp thoại giao)
15. `/bai-tap/trac-nghiem/tao` (chọn bài/chủ đề, checkbox)
16. `/bai-tap/de/[id]` và `/bai-tap/de/[id]/in` (tờ đề, đáp án, phiếu trả lời; in sáng)
17. `/bai-tap/giao/[id]` và `/bai-tap/giao/[id]/lam-bai` (nút đáp án A–D, dải số câu, trạng thái chọn/đúng/sai)
18. `/bao-cao` (thanh, biểu đồ, bảng)
19. `/tim-kiem` (ô tìm, kết quả, chế độ che)
20. `/phu-huynh` (SĐT phụ huynh, che)
21. `/cai-dat` (nút phân đoạn `segmented`, công tắc, vùng dữ liệu, hộp xác nhận xoá, nhãn giao diện)
22. `not-found` (trang 404)

Ngoài `(app)`:
23. `/login` (phải GIỮ NGUYÊN khi html đang tối; kiểm cả hai chế độ đăng nhập)

Thành phần kiểm riêng (chụp ở trạng thái đủ):
- Khung: sidebar đầy đủ, rail, tab bar mobile, topbar, nút Tự động/Ngày/Đêm (3 trạng thái), logo trong sidebar/topbar, liên kết "Bỏ qua điều hướng".
- Băng: dữ liệu mẫu (violet), che kết quả, lỗi dữ liệu (danger), toast 4 loại.
- Hộp thoại (`modal.tsx`), menu `…`, `Switch`, `SegmentedControl`, `TextInput/Select/TextArea/CheckBox`, ô nhập lỗi và trạng thái disabled, `Tabs`.
- Skeleton đang tải, trạng thái rỗng, trạng thái lỗi, trạng thái thành công.
- Chuyển lúc đang mở: đổi chế độ không nháy, giữ vị trí cuộn và nội dung nhập dở.
- Đổi mốc 18:00 và 06:00 ở chế độ Tự động (giả lập đồng hồ).
- In thử với app đang tối: bản xem trước và hộp thoại in phải nền trắng.

---

## 5. Điểm lệch khỏi thiết kế gốc cần người dùng duyệt

1. Nút "Giao diện Trang chủ" đổi tên thành "Giao diện" (áp dụng toàn app); văn bản trong Cài đặt đổi theo.
2. `hover` nút chính đổi từ nền tối hơn (sáng) sang nền sáng hơn (tối); trong chế độ tối hover làm sáng lên.
3. Thêm token `*-fill`, `bar`, `app`, `surface-raised` (không đổi giao diện bản sáng).
4. Viền xanh dương `#b9d0ee` ở nút đứt của Trang chủ đổi sang xanh lá `brand-400` (đồng bộ với bảng màu thương hiệu).
5. Logo trong chế độ tối nằm trong viên sáng cho tới khi có bản logo đảo màu.
6. Thống nhất màu mức C giữa `gradebook/bits.tsx` (xám) và `config/assessment/index.ts` (cam).

## 6. Rủi ro

| Rủi ro | Mức | Cách xử lý |
|---|---|---|
| Nền nút `-700` + chữ trắng bị mất chữ khi đảo token | Cao | Mục 2.3 (token `-fill`) |
| `.paper` thừa kế token tối: chữ sáng trên giấy trắng | Cao | Đảo sáng cho `.paper` (mục 3.1) |
| Logo biến mất do `mix-blend-multiply` trên nền tối | Cao | Viên sáng (mục 2.4) |
| Nút banner đêm `color: brand-800` thành sáng trên `leaf-300` sáng | Cao | Viết cứng `#115229` |
| Nháy sáng→tối lúc tải | Trung bình | Script trong `<head>` + `suppressHydrationWarning` |
| `bg-white/…`, hex trực tiếp còn sót | Trung bình | Danh sách mục 2.4; chạy `grep` kiểm trước khi bàn giao |
| Ảnh minh hoạ nền trắng nổi bật trên nền tối | Trung bình | Viên sáng; xem ảnh chụp |
| Mức tương phản ước tính của teal/pink fill, brand-400 làm viền | Thấp | Đo lại trên ảnh chụp |
| Thẻ chỉ hơn nền ~1,5:1 | Thấp | Viền mờ + bóng (mục 1.8), nền `surface-raised` cho lớp nổi |
