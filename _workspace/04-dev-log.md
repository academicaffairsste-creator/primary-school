# 04 · Dev log — Sprout

Người viết: web-developer · Cập nhật: 2026-12-02 (vòng sửa 1) · Milestone: **M1 (Khung app + Trang chủ)**, xong vòng sửa 1, chờ QA kiểm lại (T9)

---

## 0. Vòng sửa 1 (sau `05-qa-report.md` + QĐ 22), 2026-12-02

### 0.1 Kết quả chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run build` | **Pass.** Next.js 16.4.6, TypeScript pass, 16 route + `/_not-found` (trang 404 tiếng Việt mới) |
| `npm test` | **Pass: 4 file, 69 test** (trước: 3 file, 55 test) |
| `npm run lint` | **Exit 0, 0 lỗi, 2 cảnh báo.** Cả 2 cảnh báo nằm ở `_workspace/03-mockups/mock.js` (file của agent thiết kế đang làm, `'e' is defined but never used`), không thuộc mã nguồn app. Tôi không sửa file đó. Nếu muốn lint sạch hẳn, nên thêm `_workspace/**` vào ignore của ESLint (chưa làm, vì là cấu hình chung) |
| `npx tsc --noEmit` | Pass |
| Chrome headless (CDP, `next start -p 3210`) | Trang đăng nhập ngày/đêm ở 390, 768, 1024, 1440, 1920: **không tràn ngang, 0 lỗi console**, mọi chữ đạt ngưỡng (bảng 0.4). Drawer 1024px: mở thì focus vào nút "Thu gọn" trong drawer; 25 lần Tab/Shift+Tab vẫn ở trong drawer; Esc đóng và trả focus về nút "Mở thanh điều hướng đầy đủ" |

Ghi chú quy trình: trong lúc chỉnh CSS, tôi có gửi request đọc (GET) tới dev server sẵn có ở cổng 3000 (không phải tôi mở) để chụp thử. Sau khi được nhắc, tôi chuyển hẳn sang server riêng ở cổng 3210. Tôi không tắt hay khởi động lại server ở cổng 3000. Server 3210 và các Chrome headless đã tắt khi xong.

**Ảnh chụp** (scratchpad, bản build production):
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-day-1440.png`
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-night-1440.png`
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-day-390.png` và `login-day-390-full.png` (toàn trang)
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-night-390.png` và `login-night-390-full.png`
- Cùng thư mục có thêm ảnh 768/1024/1920 và `contrast-report.json` (số đo từng đoạn chữ)

### 0.2 Phần A: lỗi QA đã sửa

| ID | Đã làm |
|---|---|
| **S1** | (1) `validateData` (`src/lib/db/backup.ts`) **bắt buộc có `meta`, `teacher`, `settings`** và kiểm tra kỹ từng trường. `meta: null` hoặc thiếu meta thì bị từ chối bằng thông báo "không phải file sao lưu… hoặc đã bị hỏng". (2) `restoreBackup` (`repository.ts`) **tự kiểm tra lại file** (gọi thẳng với dữ liệu chưa kiểm tra sẽ ném `RestoreError`, không ghi gì). Sau đó ghi đè trong **một transaction Dexie**, đọc lại số lớp/HS/điểm danh/nhận xét **ngay trong transaction** và đối chiếu với file: lệch thì ném lỗi, cả transaction bị huỷ. (3) **`reload()` không còn gọi `ensureSeeded`**: chỉ lần mở app đầu tiên mới có thể nạp dữ liệu mẫu. (4) `ensureSeeded` chỉ nạp khi máy **thật sự trống** (không có meta và mọi bảng rỗng). Nếu có dữ liệu mà mất meta thì chỉ tạo lại meta (`isSample=false`), không nạp đè. (5) Thông báo thành công dùng **số đọc lại từ máy**: "Đã khôi phục từ file: N lớp · N học sinh · …". Khi lỗi, modal báo "Chưa khôi phục được. Dữ liệu trên máy vẫn giữ nguyên như trước." kèm chi tiết. **Test:** tái hiện S1 (`meta: null` → bị từ chối, gọi thẳng `restoreBackup` → `RestoreError`, dữ liệu giữ nguyên); thiếu meta/teacher/settings; khôi phục file thật xong `ensureSeeded()` = `false` và dữ liệu đúng là của file; mất meta thì không nạp đè; **lỗi giữa chừng** (giả lập `comments.bulkPut` lỗi sau khi các bảng khác đã bị xoá và ghi) thì `loadAll()` vẫn y hệt trước |
| **M-04** | Validator kiểm thêm: nhận xét → HS phải tồn tại; `guardian` phải là object có `relation` ∈ {Mẹ, Bố, Ông, Bà, Khác}, `phone`/`zalo` là chuỗi; `gender` ∈ {nam, nu}; `group` là số nguyên; `periodTimes` không rỗng và đúng `HH:MM` (00:00–23:59); lịch/điểm danh → lớp phải tồn tại; lớp chủ nhiệm → lớp phải tồn tại; không trùng khoá chính ở lịch, điểm danh, nhận xét; `maxClassSize` thuộc 1–35. Có 6 test mới |
| **M-05** | Hook mới `src/lib/client/use-focus-trap.ts`: khi mở thì focus vào phần tử đầu tiên, Tab/Shift+Tab chạy vòng trong vùng, Esc đóng, đóng thì trả focus về nút mở, focus lọt ra ngoài thì kéo về. Dùng cho drawer 768–1279 và sheet "Thêm" trên điện thoại. Lớp phủ đổi từ `<button>` thành `div aria-hidden` (bấm chuột vẫn đóng được) |
| **M-01** | Nguồn duy nhất: **`src/config/milestones.ts`** (bảng v2 + map tính năng → milestone). `nav.ts`, Cài đặt, ô tìm kiếm, trang Điểm danh "Sắp có" và thẻ "Bài chờ chấm" đều đọc từ đây. Kết quả: Lớp học/Điểm danh/Tìm kiếm **M2**, Giáo án **M3**, Báo cáo 1 HS **M4**, Sổ điểm **M5**, Lịch dạy **M6** (Cài đặt Năm học đi cùng), Thư viện và Bài tập **M7**. Phụ huynh vẫn ghi "chưa lên lịch" |
| **M-02** | `SCHOOL_RULES.maxClassSizeLimits = { min: 1, max: 35 }`, kèm ghi chú lý do ngay trong cấu hình (tối đa 35, tỉnh chỉ được giảm). Thêm `isValidMaxClassSize()`. `effectiveMaxClassSize` **không kẹp ngầm** nữa: giá trị sai thì dùng 35 (file ngoài 1–35 đã bị validator từ chối). Có test |
| **M-03** | Tiết đã qua **không còn `opacity-60`**. Dùng nền trung tính `surface-muted` + viền nét đứt, tên môn `ink-700` (≈ 8,6:1), dòng phụ `ink-600` (≈ 7:1), giờ gạch ngang, và chip "✓ Đã qua" (`ink-600` trên trắng ≈ 7,6:1). Lệch design §7.2, ghi ở 0.5 |
| N-02 | Nút "Mở phần Dữ liệu" `min-h-11` (44px) |
| N-03 | Tab "Lớp học"/"Sổ điểm" trên điện thoại có chấm cam và chữ "Sắp có" nhỏ dưới nhãn |
| N-04 | Nút đóng tìm kiếm 44×44. Link "Bỏ qua điều hướng" cao 44px khi focus |
| N-05 | `src/app/not-found.tsx`: trang 404 tiếng Việt, có nút "Về Trang chủ" |
| N-06 | Thẻ thống kê "Cần quan tâm" chỉ hiện **số** và "Xem danh sách →", không hiện tên. Danh sách tên bên dưới giữ nguyên (gom vào công tắc che kết quả ở M2) |
| N-07 | Nhận xét mẫu 5a-004 đổi thành "Em nghỉ ốm mấy hôm, đã nhắn hỏi thăm phụ huynh…", không còn mâu thuẫn với điểm danh P |
| N-08 | Khi `meta.isSample = false`: ẩn thẻ Bài tập/Phụ huynh/Trò chơi mẫu. Thẻ "Bài chờ chấm" hiện "—" và "Sắp có (M7)". Thẻ "Có mặt hôm nay" hiện "Chưa có lớp chủ nhiệm" nếu không có lớp |
| N-09 | Menu thẻ GV bỏ `role=menu/menuitem` và dùng nút + danh sách thường (`aria-expanded`, `aria-controls`). Ô tìm kiếm bỏ `combobox/listbox` và dùng `aria-describedby` trỏ tới hộp `role=status` |
| N-10 | "cuối kì" → "cuối kỳ" |
| N-11 | Trang đăng nhập làm lại: nút "Đăng nhập bằng tài khoản trường" nằm 1 dòng ở 390px (chữ 13px, `nowrap`, chip "Sắp có" cùng hàng) |
| N-01 | Trang đăng nhập làm lại theo QĐ 22. Số đo mới ở 0.4 |

### 0.3 Phần B: trang đăng nhập theo QĐ 22

File chính: `src/components/login/login-screen.tsx`, `src/app/globals.css` (token `--lg-*` và lớp `.lg*`), `src/lib/login-stats.ts` (+ test).

- **Bố cục ≥ 1024** (lưới 58/42, 2 hàng):
  - **Thanh trên kính**: logo Sprout trái; giữa có Giới thiệu · Tính năng · Chương trình (anchor trong trang) · Liên hệ (chip "Sắp có", không bấm được); phải là công tắc Tự động/Ngày/Đêm dạng pill kính.
  - **Tấm kính lớn trái**: bo 36px, phủ cả 2 hàng. Bên trong: chip "🌱 Grow every lesson"; tiêu đề 3 dòng **"Soạn bài. / Điểm danh. / Kết nối."**, dòng cuối màu nhấn (ngày `#8af2cf` xanh ngọc, đêm `#a3d96b` có glow); mô tả; form (email/mã GV và mật khẩu cạnh nhau, nút hiện mật khẩu, Caps Lock, ghi nhớ, "Quên mật khẩu? Sắp có", nút pill gradient "Đăng nhập", nút phụ "Đăng nhập bằng tài khoản trường · Sắp có", ghi chú bản demo và "Điền tài khoản demo"); hàng 3 điểm nổi bật (Lưu trên máy · Theo TT27 / TT89 · Bảo mật dữ liệu HS), icon trong ô kính, ngăn bởi vạch mảnh, có dòng phụ.
  - **Linh vật**: ảnh nền tạm full-bleed `object-cover` giữa. Rùa và đom đóm nằm sẵn ở nửa phải; tấm kính phủ vùng chữ in sẵn của ảnh.
  - **Thanh số liệu kính**: góc phải dưới, 4 ô (icon, số, nhãn): **35** HS tối đa mỗi lớp (`SCHOOL_RULES.maxClassSize`), **75** bài Toán 5, **66** bài Tiếng Việt 5, **32** hoạt động Mĩ thuật 5 (`countLessons()` đếm từ JSON). Test đối chiếu với số đếm độc lập từ JSON. Dòng "Ảnh nền TẠM…" đặt trong thanh này để đọc được.
  - Ở 1440×900 trang vừa đúng 900px, không cuộn.
- **< 1024**: tấm kính chiếm toàn bề rộng. Trên tấm kính có "ô cửa sổ" 2:1 cắt phần linh vật từ ảnh tạm. Thanh số liệu thành lưới 2×2 dưới form. Menu giữa ẩn. 2 nút đăng nhập xếp dọc ở < 640 và ở 1024–1279. 390px không tràn ngang.
- **Che chữ in sẵn của ảnh tạm**: tấm kính lớn và thêm 3 "dải mờ" trong lớp cảnh (`.sp-scene-veil-top/bottom/left`: `backdrop-filter: blur(22px)` + gradient tối, viền mờ dần). Các dải này che phần nav của ảnh ("AquaLife", "Lumo", "Features…", "Get started") và thẻ ở mép dưới ảnh đêm. Trên ảnh chụp 390–1920 không còn đọc được chữ thương hiệu của ảnh. Ảnh đêm còn lộ khung ô tìm kiếm (chỉ có nút mũi tên, không có chữ) ở giữa phải.
- **Liquid glass**, token thực tế:

| Token | Ngày | Đêm |
|---|---|---|
| Tint (`--lg-tint`) | trắng 0,20 → 0,12 → 0,10 (135°) | xanh rừng `rgba(30,84,58,.30)` → `rgba(14,42,31,.22)` → `.18` |
| Scrim tối sau tint (`--lg-scrim`) | `rgba(4,20,66,.54 → .60)`; thanh trên + số liệu `.56 → .72` (ngang) | `rgba(2,12,8,.36 → .44)`; mạnh `.42 → .50` |
| Blur | `blur(24px) saturate(180%)`; < 768: 18px | `blur(24px) saturate(170%)` |
| Viền | 1px gradient 140°: trắng .95 ở góc trên-trái → .38 → .08 → .06 → .42 ở góc dưới-phải (mask) | lá non `rgba(206,244,158,.85)` → … → `rgba(163,217,107,.40)` |
| Specular | dải trắng .26→0 ở 30% trên cùng + đốm radial góc trên-trái | tông lá .16 |
| Bóng | inset trên `rgba(255,255,255,.6)`, inset dưới .18, inset trái .12, glow trong 28px; ngoài `0 30px 80px rgba(3,14,52,.38)` + `0 4px 14px` | inset lá .38; ngoài `rgba(0,0,0,.5)` + glow lá |
| Ô nhập | trắng .14 trên nền tối `rgba(4,18,60,.22)`, viền trắng .50, chữ trắng, placeholder `#e8eeff` | trắng .12 trên `rgba(0,8,4,.12)`, viền `rgba(214,240,190,.48)`, placeholder `#d3e8da` |
| Nút chính | pill gradient `#1f7d47 → #12755f → #0b6c7c`, chữ trắng, glow | `#b6e67f → #a3d96b → #6fd39a`, chữ `#0b3a1c` |
| Fallback đặc (`--lg-solid`) | `rgba(9,30,84,.95)` | `rgba(8,28,20,.95)` |

  - Kính lồng trong tấm lớn (chip, ô icon, công tắc) dùng `.lg-inset` **không có backdrop-filter**, vì backdrop-filter lồng nhau chỉ thấy tấm cha.
  - **Fallback**: `@supports not (backdrop-filter)` dùng nền đặc `--lg-solid`, tắt specular, dải mờ thành nền tối .85. `prefers-reduced-transparency`: nền đặc, bỏ blur. `forced-colors`: Canvas/CanvasText, Field, ButtonFace, Highlight cho nút đang chọn. `prefers-reduced-motion`: giữ quy tắc cũ (tắt chuyển cảnh, bong bóng, đom đóm). Trình duyệt tự điền: giữ chữ trắng trên nền tối.
- **Ngày/đêm**: giữ nguyên logic (inline script gắn `data-daypart` trước khi vẽ, đồng hồ dùng chung, mốc 06:00/18:00, công tắc lưu localStorage). Ảnh nền mờ dần 1200ms qua `.sp-scene`.

### 0.4 Số đo tương phản (đo trên pixel thật, Chrome headless, build production)

Cách đo: chụp trang, rồi chụp lại khi mọi chữ, placeholder và icon trong `#sp-login` được làm trong suốt (chỉ còn nền thật sau chữ: ảnh qua kính, tint, scrim). Với từng đoạn chữ, tính tỉ lệ tương phản giữa màu chữ (đã trộn alpha) và **từng pixel nền** trong khung chữ, rồi lấy **giá trị nhỏ nhất** (trường hợp xấu nhất). Placeholder đo trong vùng chữ của ô trống. Chữ lớn = ≥ 24px, hoặc ≥ 18,66px đậm. Trang được chụp sau khi chuyển cảnh xong. Số liệu đầy đủ: `scratchpad\shots\contrast-report.json`.

| Khung hình | Chữ thường: min (đoạn thấp nhất) | Chữ lớn: min (đoạn thấp nhất) | Kết quả |
|---|---|---|---|
| Ngày 1440×900 | **5,08** ("Chào buổi chiều!"); placeholder 5,32 | **4,36** ("Kết nối.") | Đạt |
| Ngày 390×844 | **4,67** (đoạn mô tả) | **3,25** ("Kết nối.") | Đạt |
| Ngày 1024 / 768 / 1920 | 4,81 (placeholder) / 5,26 / 5,26 | 4,05 / 4,71 / 3,60 | Đạt |
| Đêm 1440×900 | **7,37** (chữ nút "Đăng nhập" `#0b3a1c` trên gradient lá); placeholder 8,74 | **3,71** ("Kết nối." `#a3d96b`) | Đạt |
| Đêm 390×844 | **7,04** (placeholder) | **4,25** ("Kết nối.") | Đạt |
| Đêm 1024 / 768 / 1920 | 5,93 / 7,37 / 7,37 | 3,64 / 6,02 / 3,17 | Đạt |

0 đoạn chữ dưới ngưỡng ở cả 10 khung hình. Nút "tài khoản trường" bị tắt vẫn đạt ≥ 7,26 dù WCAG không bắt buộc. **Biên hẹp cần QA để ý:** dòng nhấn "Kết nối." ở 1920 đêm (3,17) và 390 ngày (3,25) chỉ vừa qua ngưỡng 3:1 của chữ lớn. Khi thay ảnh nền thật (P4a/P4b) phải đo lại.

### 0.5 Điểm lệch so với spec/thiết kế (vòng này)

| # | Lệch | Lý do |
|---|---|---|
| D16 | **Không dùng SVG `feDisplacementMap`** cho khúc xạ viền. Hiệu ứng "kính" làm bằng viền gradient, specular, inset shadow nhiều hướng | `backdrop-filter: url(#…)` chỉ chạy trên Chromium. Ngoài ra kính lồng nhau thì backdrop chỉ thấy tấm cha, nên lớp khúc xạ riêng cho viền sẽ bị blur của tấm chính làm nhoè mất. Brief cho phép bỏ qua nếu không ổn định |
| D17 | Kính ngày có **thêm lớp scrim xanh đậm .54–.72** dưới tint trắng .10–.20. Ô nhập là trắng .14 trên nền tối .22 | Không có lớp này thì chữ trắng chỉ đạt 2,8:1 trên vùng tia nắng và mai rùa (lần đo đầu). QĐ 22 cho phép "lớp phủ tối nhẹ phía sau kính" |
| D18 | Thanh số liệu nằm ở **cột phải, dưới linh vật**, không đè ngang lên tấm kính như `morning.jpg` | Tấm kính phải cao hết vùng giữa (chứa cả form). Thanh đặt ở cột phải vừa che phần thẻ in sẵn ở đáy ảnh, vừa không đè lên form |
| D19 | Nav giữa: "Giới thiệu · Tính năng · Chương trình" là anchor trong trang, "Liên hệ" là nhãn "Sắp có" | Brief: không dẫn ra ngoài |
| D20 | Logo vẫn nằm trên "viên" trắng (D4 cũ) | PNG gốc có nền trắng. Hết lệch khi có P5a/P5b |
| D21 | Ô placeholder P4a/P4b 120px (D3 cũ) **bỏ**. Ở < 1024 thay bằng ô "cửa sổ" cắt linh vật từ ảnh tạm. Ở < 1024 có thêm lớp tối `rgba(3,14,50,.5)` trên ảnh nền | Ở < 1024 tấm kính phủ lên vùng sáng nhất của ảnh. Không có lớp tối thì chữ chỉ đạt khoảng 1,9:1 |
| D22 | Ảnh nền **không còn lật ngang, không blur toàn ảnh** (khác D2 cũ). Chữ in sẵn được che bằng tấm kính + 3 dải mờ | Bố cục mới khớp ảnh gốc (linh vật bên phải) và linh vật cần sắc nét |
| D23 | Tiết đã qua: nền trung tính + chip "Đã qua" thay cho `opacity .6` (design §7.2 dòng 1115) | QA M-03: opacity làm chữ tụt còn khoảng 2,8:1 |
| D24 | Thẻ "Cần quan tâm" không hiện tên (wireframe chỉ có số); ẩn thẻ mẫu khi đã xoá dữ liệu mẫu | QA N-06, N-08 |
| D25 | Sĩ số tối đa nhận 1–35 (spec US-16 cũ ghi 1–60) | Orchestrator chốt (QA M-02). Lý do ghi trong `school-rules.ts` |

Cần ui-ux-designer cập nhật `03-design.md` §7.1/§2.8 theo bảng token 0.3 (D14 trong `00-status.md`), §7.2 (tiết đã qua) và số milestone §8 theo `src/config/milestones.ts`.

### 0.6 Giới hạn còn lại

- Chưa thử Safari, Firefox, iPad thật, trình đọc màn hình; chưa đánh giá bằng mắt ở chế độ forced-colors. `prefers-reduced-transparency` và trường hợp không có backdrop-filter mới kiểm qua CSS, chưa chụp ảnh.
- Ảnh nền tạm chỉ có 735×490px nên phóng lên 1440 trở lên trông hơi mềm. Giấy phép vẫn chưa rõ; vẫn ghi "Ảnh nền TẠM", không deploy công khai.
- Thông báo lỗi khôi phục hiện chi tiết kỹ thuật trong mục "Chi tiết" (đóng sẵn).

---

## 1. Kết quả kiểm tra (chạy thật, 2026-12-02)

| Lệnh | Kết quả |
|---|---|
| `npm run build` | **Pass.** Next.js 16.4.6 (Turbopack), TypeScript pass, 16 route. `/lop/[maLop]` và `/lop/[maLop]/diem-danh` là Partial Prerender, các route khác là Static |
| `npm test` (Vitest 5.1.2) | **Pass: 3 file, 55 test** |
| `npm run lint` (ESLint 9 + eslint-config-next 16) | **Pass, 0 lỗi, 0 cảnh báo.** Lần đầu báo 12 lỗi `react-hooks/refs` (đọc `pop.open` từ object chứa ref). Đã sửa bằng cách destructure kết quả `usePopover()` |
| `npx tsc --noEmit` | Pass |
| Kiểm tra trên trình duyệt thật (Chrome headless qua CDP, `next start`) | Đăng nhập ngày/đêm; công tắc đổi cảnh không cần reload; báo lỗi khi bỏ trống ô; "Điền tài khoản demo" rồi đăng nhập thì vào `/`; Dashboard có số liệu; trang "Sắp có"; Cài đặt; khôi phục file sai bị từ chối kèm thông báo; IndexedDB có 103 HS; Đăng xuất rồi mở `/` thì bị chuyển về `/login`. Ở 1280, 1024, 800 và 390px: **không có lỗi console**, không tràn ngang |

Ghi chú khi cài: `npm install` báo vài dòng "tarball … seems to be corrupted. Trying again" rồi tự tải lại thành công. `vitest@5` cần `@types/node` ≥ 22, nên đã nâng `@types/node` lên `^24` cho khớp Node 24.21 trên máy.

## 2. Cách chạy

```bash
npm install
npm run dev        # → http://localhost:3000 (tự chuyển tới /login)
npm run build && npm start
npm test           # chạy 1 lần;  npm run test:watch để theo dõi
npm run lint
```
Tài khoản demo là `demo@sprout.vn` / `sprout`. Thực ra nhập email hoặc mã GV (≥ 3 ký tự) và mật khẩu bất kỳ cũng vào được.
Lần đầu mở app sẽ tự nạp dữ liệu mẫu. Muốn làm lại từ đầu thì vào Cài đặt, chọn "Nạp lại dữ liệu mẫu", hoặc xoá site data của localhost.

## 3. Đã làm trong M1

1. **Scaffold**: dùng `create-next-app@latest` (TS, Tailwind v4, ESLint, App Router, `src/`, npm, `--disable-git`). Tạo vào thư mục tạm `sprout-tmp/` rồi chuyển lên gốc. Không đụng tới `documents/`, `design/`, `_workspace/`, `.claude/`, `CLAUDE.md`. Đã xoá thư mục tạm. `.gitignore` của scaffold đã có `node_modules`, `.next`, `.env*`. Scaffold bật sẵn `cacheComponents` + `partialPrefetching`; tôi giữ nguyên và đã đọc docs đi kèm (cacheComponents, fonts, vitest, preventing-flash-before-hydration, SPA).
2. **Design system**: `src/app/globals.css` chép token `@theme` ở mục 2.10 (đã reset màu mặc định của Tailwind), biến `--sp-*`, `--glass-*` ngày/đêm, `.sp-glass` kèm fallback `@supports`, `prefers-reduced-transparency`, `forced-colors`, `prefers-reduced-motion`. Font Nunito (tiêu đề) và Be Vietnam Pro (thân) nạp qua `next/font/google`, subset `vietnamese` + `latin`, tự host. Icon dùng `lucide-react`.
3. **Đăng nhập giả lập** (`/login`):
   - Thẻ liquid glass trên nền toàn màn hình, 2 lớp cảnh xếp chồng, mờ dần 1200ms. Nền ngày có bong bóng, nền đêm có 10 đốm đom đóm.
   - Công tắc Tự động/Ngày/Đêm (radiogroup, dùng được phím mũi tên), lưu ở `localStorage`.
   - Tự đổi cảnh theo giờ thật mà không reload: đồng hồ dùng chung tick đúng đầu phút, hẹn thêm đúng mốc 06:00/18:00, và đọc lại giờ khi `visibilitychange`/`focus`.
   - Inline script gắn `data-daypart` trước khi vẽ để không nháy ngày → đêm.
   - Có: Caps Lock, hiện/ẩn mật khẩu, "Ghi nhớ đăng nhập" (localStorage, nếu không tick thì sessionStorage), "Quên mật khẩu?" và "Tài khoản trường" gắn "Sắp có", dòng ghi chú "Bản demo, chưa có tài khoản thật", nút "Điền tài khoản demo".
   - Logo Sprout và slogan "Grow every lesson".
4. **Khung app** (`src/app/(app)/layout.tsx`, chạy hoàn toàn phía client):
   - Kiểm tra phiên: chưa đăng nhập thì chuyển về `/login`.
   - Sidebar 9 mục theo design: chỉ "Trang chủ" đã làm, các mục còn lại có chip "Sắp có" và mở trang "Sắp có" ghi milestone dự kiến.
   - Thẻ "Mẹo hôm nay". Thẻ GV có menu: Hồ sơ & cài đặt · Sao lưu ngay · Đăng xuất. Nút bánh răng mở `/cai-dat`.
   - Topbar:
     - Ô tìm kiếm chỉ có giao diện: phím tắt `/` hoặc Ctrl K; gõ từ 2 ký tự thì hiện "Tìm kiếm sẽ có ở bản sau (M2)".
     - Chọn học kỳ (lưu vào settings).
     - Chuông nhắc việc tạo trên máy: "Lớp 5A chưa điểm danh hôm nay", "Chưa sao lưu / Đã N ngày chưa sao lưu".
   - Băng tím "dữ liệu mẫu", tắt được trong phiên. Hộp lỗi khi không đọc được IndexedDB, có nút [Thử lại] [Khôi phục].
   - Link "Bỏ qua điều hướng".
   - Responsive:
     - ≥ 1280: sidebar 220px.
     - 768–1279: rail 72px, có nút `panel-left-open` mở sidebar đầy đủ dạng lớp phủ.
     - < 768: tab bar dưới (Trang chủ · Lớp học · nút tròn Điểm danh · Sổ điểm · Thêm). Mục "Thêm" mở bottom sheet chứa các mục còn lại, chọn học kỳ và Đăng xuất.
5. **Trang chủ**: số liệu tính bằng hàm thuần `buildDashboard(data, now)` trong `src/lib/dashboard.ts`.
   - **Banner chào**:
     - Lời chào đổi theo buổi: sáng / trưa / chiều / tối.
     - Nền ngày/đêm dùng chung logic với trang đăng nhập. Có tuỳ chọn "Luôn ban ngày" trong Cài đặt.
     - Nút theo ngữ cảnh: "Điểm danh lớp 5A →" khi chưa điểm danh, "Xem lịch dạy hôm nay →" khi đã điểm danh.
     - Linh vật để placeholder P3 (bản ngày và bản đêm).
   - **4 thẻ thống kê**:
     - Học sinh 5A: 35, dòng phụ "3 lớp · 103 HS".
     - Có mặt hôm nay: 33, "94% · 33/35".
     - Bài chờ chấm: 26, gắn chip **Mẫu**.
     - Cần quan tâm: 3, kèm tên các em.
   - **Lịch dạy hôm nay**:
     - Lấy từ thời khoá biểu mẫu theo thứ trong tuần, màu theo môn.
     - Tiết đang dạy có viền trái và chip "Đang dạy". Tiết đã qua mờ đi.
     - Có vạch "Buổi chiều".
     - **Tên bài gợi ý lấy từ dữ liệu SGK lớp 5 theo tuần ước lượng** (Toán, Tiếng Việt, Mĩ thuật), có ghi chú "ước lượng".
   - **Danh sách Cần quan tâm**: em được GV gắn cờ, hoặc vắng ≥ ngưỡng trong tháng.
   - **Thẻ Điểm danh**: vòng 33/35, Có phép 1, Không phép 1, "Đã lưu lúc 07:32", nút "Điểm danh nhanh".
   - **Thẻ mẫu** (gắn chip "Mẫu"): Bài tập cần chấm, Phụ huynh, Trò chơi lớp học (placeholder P11).
   - Có skeleton khi đang tải và trạng thái rỗng (cuối tuần, chưa có lớp).
6. **Dữ liệu**:
   - **Dexie 4** (IndexedDB), DB tên `sprout`, schema v1 gồm 8 bảng: meta, teacher, settings, classes, students, attendance, schedule, comments.
   - **Tầng repository**: `SproutRepository` (interface) và `DexieRepository` (`src/lib/db/repository.ts`). Component chỉ gọi interface. M7 chỉ cần viết `ApiRepository` rồi thay trong `getRepository()`.
   - **Seed** chạy lần đầu, bằng hàm thuần `buildSampleData(now)` dùng PRNG cố định (cùng thời điểm thì ra cùng dữ liệu):
     - Các lớp: 5A (chủ nhiệm, **35 HS hư cấu** đặt tay), 5B (35 HS) và 5C (33 HS) sinh từ bộ tên. GV dạy Khoa học ở 5B, 5C.
     - Thời khoá biểu GV, nhận xét mẫu.
     - Điểm danh 5A mọi ngày học từ 07/09/2026 tới hôm nay. Hôm nay chỉ có bản ghi nếu đã qua 07:32 của một ngày thường.
     - SĐT phụ huynh dùng đầu số **0123** (đã ngừng dùng từ 2018) để không trùng số thật.
7. **Cấu hình đánh giá tập trung**: `src/config/assessment/tt27-tt89-lop5.json` (nội dung đúng mục 4.2 của design) và `src/config/assessment/index.ts` (kiểu TS, `TONE_CLASSES`, `subjectHasTest`, `validateScore`). Cài đặt > Đánh giá đọc file này để hiện nhãn "bản tạm" và bảng môn × kỳ có KTĐK. Chưa có màn Sổ (M3).
8. **Cài đặt** (`/cai-dat`):
   - **Dữ liệu**:
     - Sao lưu: tải `sprout-saoluu-YYYY-MM-DD.json` và ghi lại `lastBackupAt`.
     - Khôi phục: modal 640, chọn file hoặc kéo thả. File được kiểm tra định dạng, sau đó hiện bản xem trước "Sao lưu ngày … · N lớp · N HS · N bản điểm danh · N nhận xét", kèm cảnh báo ghi đè và nút "Sao lưu dữ liệu hiện tại trước", rồi mới có [Huỷ] [Khôi phục]. File sai thì báo "File này không phải file sao lưu của Sprout, hoặc đã bị hỏng." và cho chọn file khác. File từ phiên bản mới hơn được báo riêng.
     - Xoá dữ liệu mẫu: phải tick xác nhận. Hồ sơ GV và cài đặt được giữ lại.
     - Nạp lại dữ liệu mẫu: có hộp xác nhận.
     - Hiện dung lượng đang dùng.
   - **Hồ sơ GV**: sửa được Cô/Thầy, tên gọi, lớp chủ nhiệm.
   - **Năm học**: chỉ xem. Riêng **sĩ số tối đa thì sửa được**.
   - **Đánh giá**: hiện thông tin từ file cấu hình.
   - **Giao diện**: chọn banner Theo giờ / Luôn ban ngày, và giao diện trang đăng nhập Tự động / Ngày / Đêm.
   - **Giới thiệu**: quyền riêng tư, giấy phép, Đăng xuất.
9. **Test** (`src/**/*.test.ts`):
   - `daypart.test.ts`:
     - Biên **05:59 → đêm, 06:00 → ngày, 17:59 → ngày, 18:00 → đêm** (cả 05:59:59 và 17:59:59).
     - Chế độ Tự động/Ngày/Đêm, lời chào theo buổi, mốc chuyển kế tiếp (kể cả sang năm mới).
   - `db/backup.test.ts` (fake-indexeddb):
     - Sao lưu → đổi dữ liệu → khôi phục thì **dữ liệu giống hệt**.
     - Khôi phục sang DB trống (máy mới) cũng giống hệt.
     - Tóm tắt xem trước đúng. Tên file đúng.
     - **File sai bị từ chối**: không phải JSON, JSON của app khác/`[]`/`null`, phiên bản mới hơn, thiếu mảng, HS thiếu họ tên, HS thuộc lớp không tồn tại, mã điểm danh lạ, trùng mã HS.
     - Khi file bị từ chối thì dữ liệu trên máy giữ nguyên.
   - `dashboard.test.ts`:
     - Seed: 35 HS, không trùng mã, chạy lại ra cùng dữ liệu.
     - Điểm danh 33/35. Nhắc việc. Cần quan tâm (cờ và ngưỡng vắng trong tháng).
     - Lịch theo tiết và trạng thái đang dạy. Tên bài theo tuần. Cuối tuần. Dữ liệu rỗng.
     - Tuần học. Kiểm tra form đăng nhập.
     - Cấu hình đánh giá (môn có KTĐK, điểm nguyên 0–10).
     - Sĩ số tối đa. Mẹo không thúc ép nhận xét.

## 4. Cấu trúc thư mục chính

```
src/
  app/
    layout.tsx              font, metadata, ToastProvider
    globals.css             token Tailwind v4 + kính + cảnh ngày/đêm
    icon.svg                favicon TẠM (mầm cây vẽ tay)
    login/page.tsx          → components/login/login-screen.tsx
    (app)/layout.tsx        → components/shell/app-shell.tsx (kiểm tra phiên + nạp dữ liệu)
    (app)/page.tsx          Trang chủ → components/dashboard/dashboard.tsx
    (app)/cai-dat/          Cài đặt → components/settings/*
    (app)/lop, lop/[maLop], lop/[maLop]/diem-danh, giao-an, so-diem, hoc-lieu, lich-day, bai-tap, phu-huynh, bao-cao
                            trang "Sắp có" (components/coming-soon.tsx)
  components/ui/            primitives (Button, Chip, Card, Avatar, ProgressBar, AttendanceRing, SproutLogo/Mark), modal, toast, placeholder
  components/shell/         sidebar (+ rail/drawer), topbar, mobile-tabbar, app-shell
  config/
    assessment/             cấu hình đánh giá TT27/TT89 (JSON + kiểu)
    school-rules.ts         quy định Điều lệ trường: sĩ số tối đa, không xếp hạng
    nav.ts                  9 mục điều hướng + trạng thái ready/milestone
    placeholders.ts         danh sách P1…P13 (đổi ready=true khi có ảnh thật)
  data/
    curriculum/*.json       copy từ _workspace/02-data (Toán 75, TV 66, MT 32 bài)
    sample/                 HS 5A hư cấu, nội dung thẻ mẫu tĩnh, mẹo
  lib/
    daypart.ts, date.ts, dashboard.ts, curriculum.ts, subjects.ts   logic thuần (có test)
    db/                     types, dexie-db, repository, seed, backup
    client/                 clock (useNow/useDaypart), session, prefs, storage-store, data-context, use-popover, backup-actions
public/brand/sprout-logo.png · public/tam/*-TAM.jpg (ảnh nền tạm) · public/placeholders/ (trống, chờ ảnh)
vitest.config.mts
```

## 5. Thư viện thêm và lý do

| Thư viện | Loại | Lý do |
|---|---|---|
| `dexie` ^4.4.7 | runtime | Spec gợi ý dùng Dexie. Chọn Dexie thay `idb` vì có khai báo schema/chỉ mục và nâng cấp phiên bản (`version().stores().upgrade()`), transaction nhiều bảng gọn (cần cho khôi phục "thay toàn bộ" an toàn), `bulkPut`. Kiểu TS tốt (`EntityTable`). Giấy phép Apache-2.0 |
| `lucide-react` ^1.86 | runtime | Bộ icon do design chọn (ISC) |
| `vitest` ^5.1.2 | dev | Test logic, theo docs Next.js |
| `fake-indexeddb` ^6.2.8 | dev | Chạy Dexie trong Node để test sao lưu/khôi phục thật qua IndexedDB |
| `@types/node` ^20 → ^24 | dev | vitest 5 yêu cầu ≥ 22. Máy chạy Node 24 |

Không thêm thư viện kiểm tra schema (zod…): validator file sao lưu viết tay trong `backup.ts`.

## 6. Điểm lệch so với spec/design và lý do

| # | Lệch | Lý do |
|---|---|---|
| D1 | Sidebar dùng slogan **"Grow every lesson"** thay cho "Dạy · Kết nối · Theo dõi" trong 03-design | Theo quyết định 12 trong spec (slogan đã chốt) |
| D2 | Trang đăng nhập dùng **ảnh nền tạm `morning.jpg`/`afternoon.jpg` lật ngang**, blur 7px, phủ màu 40–45% và gradient trái, có dòng chú thích "Ảnh nền TẠM … không dùng cho bản công khai" | Ảnh có chữ thương hiệu khác ở nửa trái. Lật ngang để linh vật nằm bên trái đúng bố cục design (minh hoạ trái, thẻ phải), còn vùng chữ chuyển sang phải nằm dưới thẻ kính. Khi có P4a/P4b thật thì bỏ lật |
| D3 | Ô placeholder P4a/P4b chỉ hiện ở màn < 1024 (120px, trên thẻ). Ở ≥ 1024 không có khung P4, vì ảnh nền tạm đã có linh vật | Tránh đặt khung nét đứt đè lên linh vật trong ảnh nền |
| D4 | **Logo trên thẻ kính ban ngày cũng đặt trong "viên" trắng** (design chỉ nói viên trắng cho ban đêm) | PNG gốc có nền trắng đặc, không trong suốt. `mix-blend-multiply` không xoá được nền trên kính (để lại ô trắng lệch tông). Hết lệch khi có logo SVG (P5a) |
| D5 | Rail 72px và favicon dùng **mầm cắt từ PNG** (biểu tượng P5c tạm), favicon là SVG mầm vẽ tay | Design cho phép tạm dùng chữ "S". Phần mầm cắt từ PNG chỉ thu nhỏ, không bị mờ, nên nhận diện thương hiệu tốt hơn |
| D6 | Thẻ thống kê "Học sinh" hiện **sĩ số lớp chủ nhiệm (35)**, dòng phụ "3 lớp · 103 HS" | Khớp wireframe (36 → 35 sau cập nhật sĩ số) |
| D7 | Thêm thẻ **"Cần quan tâm · Needs attention"** (danh sách tên + lý do) ở cột chính, dưới "Bài tập cần chấm". Wireframe chỉ có thẻ thống kê | Brief M1 yêu cầu khối "cần quan tâm". Danh sách lấy từ dữ liệu thật, không xếp hạng |
| D8 | Dòng lịch có thêm **tên bài gợi ý từ SGK theo tuần ước lượng** | Dùng dữ liệu chương trình đã có. Có ghi rõ "ước lượng, chưa phải giáo án" |
| D9 | **Tuần học tính từ 07/09/2026** (Cài đặt mặc định theo design 7.6), nên ngày 02/12/2026 là **Tuần 13**. Spec 9.1 lại giả định "Tuần 12 = 30/11–04/12" | Hai tài liệu mâu thuẫn. Chọn giá trị trong Cài đặt của design vì đó là tham số chỉnh được. **Cần product-planner hoặc người dùng chốt** ngày bắt đầu tuần 1 |
| D10 | **Dữ liệu mẫu có sẵn bản điểm danh hôm nay** (33/35, lưu 07:32) nếu đang là ngày thường sau 07:32 | M1 chưa có màn điểm danh. Seed sẵn để Dashboard có số liệu để demo. Trước 07:32 hoặc ngày hôm sau thì hiện trạng thái "Chưa điểm danh" đúng như design |
| D11 | Ở 768–1279, chip học kỳ vẫn ghi đủ "Học kỳ 1 · 2026–2027", chưa rút gọn thành "HK1 ▾" | Dùng `<select>` gốc để dễ truy cập. Ô vẫn vừa ở 1024 |
| D12 | Bố cục Trang chủ ở 768–1023: cột chính xếp trước, cột phải (Điểm danh, Phụ huynh, Trò chơi) xếp sau dạng lưới 2 cột | Gần với design (1 cột) nhưng thứ tự khác chút: thẻ Điểm danh nằm dưới Lịch thay vì cạnh Lịch. Sửa ở M2 nếu cần |
| D13 | "Bắt đầu lớp thật" ở băng dữ liệu mẫu dẫn tới Cài đặt > Dữ liệu. Sau khi xoá dữ liệu mẫu thì về Trang chủ (trạng thái rỗng), không về `/lop` | `/lop` là "Sắp có" ở M1 |
| D14 | Nút "Điểm danh lớp 5A →", "Điểm danh nhanh", thẻ "Cần quan tâm" và tab Điểm danh trên điện thoại dẫn tới trang "Sắp có" (`/lop/5a/diem-danh`, `/lop/5a`) | Màn điểm danh và danh sách HS thuộc M2 |
| D15 | Đăng nhập "nhập gì hợp lệ cũng vào": email đúng dạng, hoặc mã GV ≥ 3 ký tự không có dấu cách, và mật khẩu không trống | Brief M1. Lỗi dùng hộp danger-50 như design |

### Cập nhật theo quy định mới (Điều lệ trường 2026, TT15/2026; coordinator chuyển, 2026-12-02)

Nguồn: `documents/Điều lệ trường tiểu học 2026 - dành cho giáo viên lớp 5.md`. Chính file này ghi chú cần đối chiếu với văn bản gốc.

| # | Thay đổi | Chi tiết |
|---|---|---|
| R1 | **Sĩ số tối đa 35 HS/lớp** (khoản 3 Điều 16) | Dữ liệu mẫu 5A giảm từ **36 xuống 35 HS** (bỏ em cuối danh sách). Các số liệu đổi theo: điểm danh 33/35 (1 P, 1 K), 94%, tổng 103 HS. Thẻ bài tập mẫu đổi mẫu số thành /35. Các chữ "36 học sinh" trên UI đã đổi hết. Test đã cập nhật |
| R2 | **"Sĩ số tối đa" vào cấu hình tập trung** | `src/config/school-rules.ts` có `SCHOOL_RULES.maxClassSize = 35`, giới hạn 10–35, kèm ghi chú nguồn. `SettingsRecord.maxClassSize` không bắt buộc, nên file sao lưu cũ không có trường này thì dùng 35. **Sửa được ở Cài đặt > Năm học** (số nguyên 10–35, cho tỉnh quy định thấp hơn) |
| R3 | **Cảnh báo nhẹ khi lớp vượt mức** | `oversizedClasses()` trong `dashboard.ts`. Trang chủ hiện băng cam (`role="status"`): "Lớp … có N học sinh, vượt sĩ số tối đa 35…", kèm link Cài đặt. Thẻ "Học sinh" có chip "Vượt 35". Không chặn thao tác. Màn thẻ lớp (`/lop`) sẽ dùng cùng hàm ở M2 |
| R4 | **Không so sánh, không xếp hạng HS** (khoản 2 Điều 22) | Ghi thành nguyên tắc `SCHOOL_RULES.noStudentRanking`. M1 không có bảng xếp hạng hay "top học sinh". Danh sách "Cần quan tâm" là danh sách hỗ trợ, xếp theo STT, không xếp theo thành tích. **M3 (Sổ theo dõi) chỉ được thống kê dạng tổng hợp theo mức** |
| R5 | **Nhận xét không bắt buộc định kỳ** | Đã bỏ mẹo "Nhận xét ngắn mỗi tuần…" và nút "Viết nhận xét" ở thẻ Mẹo (design 3.1 có nút này). Thay bằng 4 mẹo về sao lưu, che thông tin khi chiếu màn hình, liên hệ riêng phụ huynh khi cần, đăng xuất ở máy chung. Nút trong thẻ Mẹo đổi thành "Mở phần Dữ liệu". Có test bảo đảm mẹo không chứa "mỗi tuần / nhận xét ngắn / xếp hạng / top" |
| R6 | **Việc cần designer/planner sửa ở tài liệu** | 03-design.md còn microcopy "Một câu ngắn mỗi tuần là đủ" (rỗng nhận xét, mục 7.4/9) và mục "Mẹo hôm nay" có nút "Viết nhận xét" (3.1). Hai chỗ này mâu thuẫn với R5, cần ui-ux-designer sửa trước M2. Wireframe dashboard ghi "34/36" và "36 ô" cũng cần đổi theo R1 |

## 7. Giới hạn đã biết

- **Khung app render hoàn toàn ở client** (phiên nằm trong localStorage, dữ liệu trong IndexedDB). HTML tĩnh của các trang trong `(app)` chỉ có dòng "Đang mở Sprout…". Đây là chủ ý cho MVP không có server.
- **Đăng nhập là giả lập**, không có bảo mật thật. Ai mở trình duyệt cũng xem được dữ liệu. Phải chờ M7.
- Ở trang đăng nhập, nếu trình duyệt tắt JavaScript thì vẫn có cảnh đúng ngày/đêm (nhờ inline script), nhưng lời chào chỉ là "Xin chào!" cho tới khi hydrate.
- Link `/cai-dat#du-lieu` không phải lúc nào cũng tự cuộn tới mục, vì nội dung render sau khi tải dữ liệu. Mục Dữ liệu nằm đầu trang nên ít ảnh hưởng.
- **Tìm kiếm, học kỳ**: tìm kiếm chỉ có giao diện (M2). Đổi học kỳ có lưu lại nhưng chưa có màn nào dùng (M3).
- Màn Năm học trong Cài đặt chỉ xem (trừ sĩ số tối đa). Giờ tiết, ngày bắt đầu tuần 1, ngưỡng vắng sẽ sửa được ở M4.
- Lịch dạy là dữ liệu mẫu cố định trong seed, chưa sửa được (M4). Tên bài là gợi ý theo tuần **ước lượng** của curriculum-analyst.
- Nhắc sao lưu chỉ hiện ở chuông. Chưa có nhắc theo lịch.
- `navigator.storage.estimate()` tính dung lượng của cả origin (gồm cache), nên chỉ là số ước lượng.
- Chưa test tự động cho component UI (mới có test logic). Đã kiểm tra tay bằng Chrome headless như mục 1. Chưa thử Safari/Firefox, máy thật iPad, phóng to 200% hay trình đọc màn hình.
- Nội dung chương trình: **không sửa gì** trong `02-data`. Chưa thấy lỗi dữ liệu cần báo curriculum-analyst.

## 8. Placeholder còn lại (thay ảnh: chép vào `public/placeholders/` rồi đổi `ready: true` trong `src/config/placeholders.ts`)

| Mã | File chờ | Đang hiển thị |
|---|---|---|
| P1 / P2 | `p01-banner-ngay.png`, `p02-banner-dem.png` | Gradient `--sp-banner-day/night` (theo design, chưa cần kính) |
| P3 | `p03-linh-vat-ngay.png`, `p03-linh-vat-dem.png` | Khung nhãn "P3 · Linh vật · Rùa biển / Đom đóm" trong banner |
| P4a / P4b | `p04a-dang-nhap-ngay.png`, `p04b-dang-nhap-dem.png` | Ảnh nền TẠM `public/tam/nen-dang-nhap-{ngay,dem}-TAM.jpg` (lấy từ `design/landing-page/`, **chưa rõ giấy phép, không deploy công khai**) và khung nhãn 120px ở màn < 1024 |
| P5a/b/c/d | `sprout-logo.svg`, `sprout-logo-dao-mau.svg`, `sprout-mam.svg`, favicon/icon PWA | PNG 232×123 cắt bằng CSS (`SproutLogo`, `SproutMark`), đặt trên viên trắng ở thẻ kính. Favicon `src/app/icon.svg` vẽ tạm |
| P7 | `p07-giao-vien.png` | Avatar chữ cái "LA" |
| P11 | `p11-tro-choi-lop.png` | Khung nhãn trong thẻ Trò chơi (Mẫu) |
| P13 | `p13-trong.png` | Khung nhãn ở trang "Sắp có" |
| P12, P8–P10, P14 | | Chưa dùng ở M1 |

## 9. Gợi ý cho M2

- Thêm phương thức vào `SproutRepository`: thêm/sửa/xoá HS, lưu điểm danh theo `(classId, date)`, nhận xét. Hàm `attendanceFor`, `monthlyAbsences`, `concernStudents`, `oversizedClasses` trong `dashboard.ts` dùng lại được.
- Khi có màn thật thì đổi `ready: true` trong `src/config/nav.ts`.
- Thêm/sửa HS phải nhắc khi lớp sắp vượt `maxClassSize` (R3).
- Không làm tính năng xếp hạng HS (R4).

---

## 10. Milestone M2 (2026-12-23): Lớp học, Danh sách học sinh, Hồ sơ, Điểm danh

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 6 file, 108 test** (thêm `classroom.test.ts`, `db/classroom-repo.test.ts`; sửa số liệu ở `dashboard.test.ts`, `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` (file mockup, không thuộc app) |
| `npm run build` | **Pass.** 3 route động mới là Partial Prerender (`/lop/[maLop]`, `/diem-danh`, `/hoc-sinh/[maHs]`), bọc `<Suspense>` vì `useParams` theo Cache Components |
| Chạy thử trình duyệt (Chrome headless qua CDP, `next start -p 3301`, đã tắt) | Không lỗi console; ảnh ở `_workspace/06-screens/m2/` (1280 và 500px) |

### Đã làm
- `/lop` (thẻ lớp, 2 con số lớn, tiến độ ước tính, cảnh báo 36/35, Thêm lớp + hộp thoại, tải/rỗng/lỗi), `/lop/[maLop]` (bảng 4 cột, lọc Tất cả/Cần quan tâm/Tổ/Đã chuyển đi, tìm không dấu, menu "…", Thêm/Sửa/Chuyển đi/Xoá, hoàn tác), `/lop/[maLop]/hoc-sinh/[maHs]` (5 thẻ, thêm nhận xét, thẻ ghi nhận, SĐT che 3 số giữa + hiện 30 giây, Gọi/Zalo), `/lop/[maLop]/diem-danh` (Cả lớp có mặt + Hoàn tác, Có mặt/Vắng/Muộn, Có phép/Không phép + lý do, thanh Lưu, chặn ngày tương lai, đổi ngày).
- Dữ liệu: thêm `AttendanceMark "M"` (muộn = có mặt), trường chuyển đến/chuyển đi trên `StudentRecord` (`joinedAt`, `transferredIn`, `fromSchool`, `leftAt`, `toSchool`, `leaveNote`); validator sao lưu chấp nhận các trường này. Repository thêm `addClass/addStudent/updateStudent/transferOutStudent/undoTransferOut/deleteStudent/restoreStudent/saveAttendance/addComment`. Logic thuần ở `src/lib/classroom.ts`.
- Seed: 5A 35 đang học + Phùng Gia Khang đã chuyển đi 02/10; Đặng Phương Nhi chuyển đến 05/10; 5B 36 (minh hoạ vượt sĩ số); 5C 33; hôm nay Lâm Tuấn Kiệt muộn; Minh Khang vắng có phép 15/10 và muộn 19/11. Các số dashboard chỉ tính em đang học.
- "Che kết quả": công tắc ở topbar (mọi trang) + băng nhắc; lưu `localStorage` (`sprout.maskResults`). Che: SĐT, nhận xét, thẻ, cờ, lý do vắng.
- Toast có nút hành động (Hoàn tác). Modal có `data-autofocus`, `role="alertdialog"`.
- Sửa kèm: dòng EN ở sidebar dùng `text-ink-500` (không còn opacity .7); cỡ chữ nút và nội dung hộp thoại 15px (token `text-content`, mockup E17); mục "Lớp học" bỏ nhãn "Sắp có".

### Điểm lệch so với mockup
1. Tiến độ chương trình là **ước tính theo tuần** (bài có tuần ước lượng trước tuần hiện tại), ghi rõ trên thẻ; hôm nay (tuần 16) là 73/173 = 42%, không phải 59/173 của mockup (tuần 13). Chưa có "bài đã dạy" thật (giáo án M3).
2. Ô ngày điểm danh dùng `<input type="date">` gốc thay cho nút mở lịch; định dạng hiển thị theo ngôn ngữ trình duyệt (headless Chrome hiện mm/dd/yyyy). Ngày dài tiếng Việt in ngay bên dưới.
3. Thẻ lớp không có menu "…" (Sổ chủ nhiệm, Bàn giao, Sửa lớp thuộc M4/M8, chưa làm). Menu "Thêm" ở danh sách và "Xuất PDF" ở hồ sơ là mục tắt ghi "sắp có".
4. Thẻ "Kết quả" trong hồ sơ là trạng thái "Sắp có · M5" (chưa có dữ liệu kết quả).
5. Trang hồ sơ không có thanh in riêng; nút "In" dùng `window.print()`, chưa có CSS in A4 riêng cho hồ sơ.

### Giới hạn / việc cho người khác
- Máy đã có dữ liệu mẫu cũ trong IndexedDB sẽ không tự có 5B=36, Khang đã chuyển đi, Muộn… Cần Cài đặt > "Nạp lại dữ liệu mẫu" (hoặc xoá dữ liệu site).
- Chưa có xoá/sửa nhận xét, chưa sửa STT, chưa sửa/xoá lớp, chưa đổi lớp cho học sinh.
- Tương phản: dùng đúng cặp màu đã đo trong mockup README mục 4 (không đo lại tự động bằng công cụ); chưa chạy axe. Chưa kiểm tra thật ở 390px (headless Chrome ép ~500px, đã chụp 500px; CSS 390 theo cùng breakpoint < 768).
- Spec cần bổ sung (product-planner): "Muộn" (E1), 4 cột bảng (E6/E29), điểm danh theo hàng (E31). Trang Cài đặt anchor `#nam-hoc` dùng cho liên kết sĩ số.

---

## 11. Milestone M3 (2026-12-23): Giáo án

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 8 file, 149 test** (mới: `lesson-plans.test.ts` 35 test, `db/lesson-plans-repo.test.ts` 2 test gồm nâng cấp DB v1 lên v2, 4 test sao lưu giáo án trong `backup.test.ts`) |
| `npm run lint` | 0 lỗi/0 cảnh báo ở `src` |
| `npm run build` | **Pass**; thêm route động `/giao-an/[id]` và `/giao-an/[id]/in` (Partial Prerender, bọc Suspense) |
| Chạy thử Chrome headless (CDP, `next start -p 3302`, đã tắt) | Không lỗi console. Ảnh ở `_workspace/06-screens/m3/` (1280 và 500) |

### Đã làm
- `/giao-an`: gợi ý soạn trước tuần kế tiếp (từ SGK), danh sách nhóm theo tuần (cửa sổ 2 tuần, nút tuần trước/sau), lọc môn + trạng thái, bảng (≥768) thành thẻ (<768), menu "…" (mở, in, đánh dấu đã dạy/bỏ, gắn tiết, nhân bản cho lớp khác, xoá có hoàn tác), tiến độ theo bài "Đã dạy", hộp thoại Môn → Tuần → Bài (kể cả "Môn khác" nhập tay), trạng thái tải/rỗng/lỗi.
- `/giao-an/[id]`: bài SGK (tuần, bài, tiết của bài, thêm/xoá tiết), I Yêu cầu cần đạt (Toán/Tiếng Việt để trống; Mĩ thuật điền sẵn, có nút "Chèn gợi ý còn thiếu" không ghi đè), II Đồ dùng, III Hoạt động (phút, tên, mô tả, lên/xuống/nhân bản/xoá), thanh tổng phút bám đầu (cam khi vượt, không chặn lưu), IV Điều chỉnh, tự lưu nháp sau 2 giây ngừng gõ + lưu khi rời trang, Lưu nháp, Đánh dấu đã dạy (hoàn tác), nhắc nhẹ khi tiết đã qua, gắn từng tiết vào thời khoá biểu có sẵn.
- `/giao-an/[id]/in`: tờ A4 xem trước, phạm vi (tiết / cả bài / cả tuần của lớp), bật/tắt dòng kẻ và chỗ ký, in bằng hộp in trình duyệt (CSS `@media print` + `print:hidden` ở khung app).
- Dữ liệu: bảng `lessonPlans` (Dexie version 2), `SCHEMA_VERSION` = 2, repository `saveLessonPlan/deleteLessonPlan`, validator sao lưu kiểm tra giáo án (file cũ không có giáo án vẫn khôi phục được), khôi phục đối chiếu số giáo án, "Xoá dữ liệu mẫu" xoá cả giáo án mẫu. Logic thuần: `src/lib/lesson-plans.ts`. Dữ liệu SGK dùng bản đã có ở `src/data/curriculum/`, mở rộng `src/lib/curriculum.ts` (trang, yêu cầu cần đạt, tên bài).
- Seed: giáo án mẫu tuần này (nháp), tuần trước và cũ hơn (đã dạy) cho 5A, 1 bài Khoa học nhập tay cho 5B; tiến độ giáo án khớp số ước tính ở thẻ lớp.
- Nav: bỏ nhãn "Sắp có" của Giáo án. Banner "Che kết quả" ở /giao-an nói rõ trang không có dữ liệu cá nhân nên không che gì.

### Điểm lệch so với mockup
1. Chưa có kéo-thả đổi thứ tự hoạt động; dùng menu "Lên trên/Xuống dưới" (bàn phím dùng được).
2. Tự lưu sau 2 giây ngừng gõ (mockup ghi 10 giây) để giảm nguy cơ mất chữ.
3. Cột "Cấu trúc bài" chỉ hiện từ 1536px (sidebar 220px làm 1280 không đủ chỗ); dưới đó là 2 cột, dưới 1024 là 1 cột.
4. Dưới 1536px cột Môn gộp vào ô tên bài và cột Cập nhật gộp vào ô trạng thái để bảng không tràn.
5. "Học liệu gợi ý", "Gắn học liệu", "Giao bài tập từ giáo án", "Xuất Word": chưa có dữ liệu/chức năng (Thư viện, Bài tập M7), hiện thẻ ghi "Sắp có" thay vì học liệu bịa.
6. Mẫu sample Toán bài 26 có 5 tiết (theo thời khoá biểu mẫu), mockup ghi 4.
7. Đầu tờ in để "[Tên phòng]/[Tên trường]" vì Cài đặt chưa có ô nhập.

### Giới hạn / việc cho người khác
- "Gắn vào lịch dạy": mỗi tiết của bài lưu `slot {thứ, tiết}`, chọn từ thời khoá biểu trong dữ liệu (`schedule`). Lịch dạy (M6) chưa có nên chưa hiển thị ngược lại trên lịch; `Mở Lịch dạy` dẫn tới trang "Sắp có".
- Thẻ lớp và Trang chủ vẫn hiện tiến độ ƯỚC TÍNH theo tuần, chưa chuyển sang số bài "Đã dạy" thật (chỉ trang Giáo án dùng số thật). Cần quyết định khi làm M6.
- Máy đã có dữ liệu mẫu cũ sẽ không có giáo án mẫu cho tới khi "Nạp lại dữ liệu mẫu"; vẫn soạn mới bình thường.
- Chưa có tìm kiếm giáo án trong ô tìm kiếm, chưa mẫu giáo án riêng của trường (hỏi người dùng ở README mockup mục 191).
- Số tiết của bài do GV đặt (SGK chưa có số tiết). Không phát hiện đáp án/nội dung SGK sai.
- Chưa chạy axe; tương phản dùng đúng cặp màu của design system. Ảnh 500px do headless ép; CDP chỉ chụp bản tĩnh, chưa thử in thật ra máy in.

## Co giãn 16:9 / 16:10

**Thay đổi**
- `src/components/login/login-screen.tsx`: từ 1024px trở lên, mọi khoảng cách/cỡ chữ/ô nhập/nút co theo chiều cao (`clamp()` + `dvh`): đệm ngoài, chiều cao thanh nav, tiêu đề (min của 5.3dvh và 5.2vw, tối đa 88px), đoạn mô tả, form (ô nhập 44–72px, nút 46–72px), 3 ý nổi bật, thanh số liệu. Thêm hai khoảng đệm `flex` (trước và sau form) để phân bổ khoảng trống ở màn cao. Ở màn thấp (<=830px cao) ẩn dòng phụ của 3 ý nổi bật; <=760px hạ vùng bấm hàng "Ghi nhớ/Quên mật khẩu/Điền demo" xuống 36px. Thanh số liệu chuyển 2x2 dưới 1600px (trước đây 4 cột ở >=1280 làm nhãn gãy 3 dòng). Mobile (<1024) giữ nguyên.
- `src/components/shell/topbar.tsx`: thanh trên có `max-w-[1440px]` căn giữa khớp vùng nội dung (trước đây lệch ở >=1680); nhóm nút bên phải `nowrap` (ở 1366 các nút "Tự động/Che kết quả/thông báo" bị gãy 2 dòng).
- `src/components/lesson-plans/editor-page.tsx`: LỖI có sẵn ở >=1536px. `min-[1536px]:grid-cols-3 cột` bị `lg:grid-cols-2 cột` ghi đè (thứ tự CSS), nên nội dung soạn giáo án bị dồn vào cột 300px. Sửa bằng `lg:max-[1535px]:grid-cols-...`.
- `src/components/lesson-plans/plans-page.tsx`: cùng kiểu lỗi ở lưới gợi ý (`min-[1500px]:grid-cols-4`), sửa tương tự.
- `src/app/globals.css`: `.class-grid` dùng `auto-fit` thay `auto-fill` để thẻ lớp giãn đầy hàng.

**Đã kiểm (headless Chrome qua CDP, bản build chạy cổng 3303, đăng nhập bằng cách ghi sẵn `sprout.session` vào localStorage, không đổi logic)**
- Đăng nhập: 1280x720, 1366x768, 1536x864, 1920x1080, 1280x800, 1440x900, 1680x1050, 1920x1200: `scrollHeight == innerHeight` ở cả 8 (không cuộn). Đã mở xem ảnh 1280x720 (vòng đầu), 1366x768 và 1920x1200.
- Trang chủ, /lop, danh sách HS, điểm danh, /giao-an, soạn giáo án: chụp đủ 8 kích thước, không tràn ngang (scrollWidth == innerWidth) ở tất cả. Đã mở xem: Trang chủ 1366 và 1920; /lop 1920 và 1680; danh sách HS 1536 và 1920; điểm danh 1366 và 1920; /giao-an 1920; soạn giáo án 1280 (720), 1366 và 1920. Cài đặt: chụp 1366 và 1920, chỉ mở xem 1920.
- Ảnh: `_workspace/06-screens/fit/`. Các ảnh còn lại (kích thước khác) đã chụp, đo tràn ngang, chưa mở xem từng ảnh.
- Kết quả: `npx tsc --noEmit` sạch; `npm test` 149/149 pass; `npm run lint` 0 lỗi (2 cảnh báo ở `_workspace/03-mockups/mock.js`, ngoài mã app); `npm run build` thành công.

**Hạn chế**
- Chỉ chụp chế độ ban ngày (giờ chạy là trưa); bố cục ban đêm dùng cùng cấu trúc nên không đổi kích thước, nhưng chưa mở xem ảnh đêm.
- Ở 1280x720 form rất sát: vùng bấm một số hàng nhỏ 36px (không phải nút chính); nút chính >=46px. Nhãn phụ/ghi chú vẫn dùng caption 12-13px ở màn thấp (chữ "Sắp có" 11px, ghi chú ảnh nền tạm).
- Mức tối thiểu nội dung 15px chưa áp cho toàn app (token `text-body-sm` = 14px, `caption` = 12px là thiết kế gốc, không đổi).
- Trang danh sách HS/điểm danh dài nên cuộn dọc là bình thường (chỉ trang đăng nhập yêu cầu vừa một màn hình).
- Cổng 3000 có tiến trình khác đang chạy (không phải của tôi), không đụng tới.

## 12. Milestone M4 (2026-12-23): Nhập/xuất danh sách, Sổ chủ nhiệm, báo cáo học sinh

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 10 file, 222 test** (mới: `roster-io.test.ts` 41, `homeroom-book.test.ts` 28, thêm 4 test sao lưu M4 trong `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass; thêm route `/lop/[maLop]/nhap-xuat`, `/so-chu-nhiem`, `/hoc-sinh/[maHs]/bao-cao` |
| Chrome headless (CDP, `next start -p 3304`, đã tắt) | 1280 và 500: không lỗi console, không tràn ngang. Ảnh ở `_workspace/06-screens/m4/` |

### Đã làm
- **Nhập danh sách** (`/lop/[maLop]/nhap-xuat`, `lib/roster-io.ts`): CSV (UTF-8, hoặc Windows-1258 nếu không phải UTF-8) và **dán từ Excel** (tự đoán dấu , ; TAB). 4 bước: chọn file, ghép cột (tự đoán; mã định danh/CCCD, địa chỉ, dân tộc luôn "Không nhập"), xem trước (lỗi từng dòng: thiếu tên, tên 1 từ, ngày sinh không có thật/tương lai, giới tính, tổ 1-4, SĐT; trùng tên+ngày sinh trong file; trùng tên trong lớp; sửa tại chỗ hoặc "Bỏ qua dòng"), nhập. Khớp em đã có theo tên (bỏ dấu) + ngày sinh; mặc định chỉ điền ô trống, hoặc ghi đè (ô trống trong file không bao giờ xoá). Không xoá ai; em chuyển đi chỉ khớp để không nhân đôi. Cảnh báo sĩ số theo `school-rules` (không chặn, hỏi lại "Vẫn nhập"). Nhập trong MỘT giao dịch IndexedDB; **hoàn tác** trong 10 phút khi còn ở trang. SĐT trong bản xem trước che theo "Che kết quả". Tải file mẫu.
- **Xuất danh sách**: CSV UTF-8 có BOM, CRLF, chọn cột (mặc định không có SĐT), gồm/không gồm em đã chuyển đi, chống công thức Excel (ô bắt đầu = + - @ thêm dấu nháy), SĐT ghi dạng "0912 345 678" để Excel không làm rơi số 0.
- **Sổ chủ nhiệm** (`/lop/[maLop]/so-chu-nhiem`, `lib/homeroom-book.ts`): chọn HK1/HK2/cả năm/từ-đến, bật/tắt 8 mục, chế độ SĐT (đầy đủ/che 3 số giữa/không in), xem trước A4, in bằng hộp in trình duyệt (CSS in riêng, đánh số "Trang x / y" ở lề dưới bằng `@page` có tên; trình duyệt cũ chưa hỗ trợ thì bỏ qua). Mục: bìa, thông tin lớp, danh sách (em chuyển đi nằm cuối, ghi "Đã chuyển đi ngày"), biến động sĩ số, điểm danh theo tháng (có phép/không phép, muộn không tính vắng, chỉ tính khi em còn trong lớp), ghi chép chủ nhiệm, nhận xét theo ngày (mặc định tắt), tổng hợp kết quả ("Chưa có dữ liệu" tới M5). Không xếp hạng/điểm trung bình. Che kết quả bật thì SĐT, nhận xét, ghi chép "Sự việc"/có tên em in thành "•••".
- **Ghi chép công tác chủ nhiệm** (tab thứ hai): thêm/sửa/xoá (có hoàn tác), lọc theo loại, gắn học sinh (không bắt buộc). Dữ liệu mới: bảng `homeroomNotes`, `SCHEMA_VERSION` 3, Dexie version 3, validator sao lưu (file cũ không có bảng này vẫn khôi phục được), đối chiếu số lượng khi khôi phục, xoá dữ liệu mẫu xoá cả ghi chép. Xoá học sinh gỡ liên kết ghi chép và hoàn tác gắn lại.
- **Báo cáo một học sinh** (`.../hoc-sinh/[maHs]/bao-cao`): chỉ dữ liệu của riêng em (thông tin, đi học theo tháng kèm ngày vắng/muộn, nhận xét), chọn khoảng, bật/tắt mục, SĐT mặc định che 3 số giữa, chỗ ký phụ huynh + GVCN.
- **Cài đặt > Trường**: ô "Tên trường", "Phòng GD&ĐT" (`SettingsRecord.schoolName/districtOffice`, tối đa 120 ký tự, có trong validator). Đầu tờ in của giáo án, Sổ chủ nhiệm, báo cáo HS đọc từ đây (viết hoa tự động); để trống thì in "[Tên trường]" kèm nhắc.
- Bỏ nhãn "Sắp có": menu "Thêm" ở danh sách lớp (Nhập từ file, Xuất danh sách, Sổ chủ nhiệm: chỉ hiện ở lớp chủ nhiệm) và "Báo cáo học sinh (in / PDF)" ở hồ sơ. Mục "Báo cáo" ở sidebar vẫn "Sắp có" (báo cáo tổng hợp không nằm trong M4). `CURRENT_MILESTONE` = M4. Seed: 4 ghi chép chủ nhiệm mẫu.

### Điểm lệch so với mockup/spec
1. **Không đọc .xlsx/.xls**: không thêm thư viện. Lý do: thư viện đọc Excel nặng, thêm bề mặt phụ thuộc cho dữ liệu học sinh; thay bằng CSV + dán từ Excel (chọn ô, Ctrl+C, dán). Chọn file Excel sẽ báo cách làm. Xuất cũng chỉ CSV (mở bằng Excel, Lưu thành .xlsx).
2. Dòng đầu file xuất dùng tên cột tiếng Việt ("Họ và tên", "Ngày sinh"…) thay vì `ho_ten`; file nhập lại vẫn được đoán đúng cột (có test khứ hồi).
3. Hoàn tác nhập: 10 phút VÀ khi còn ở trang (không theo dõi "sửa dữ liệu khác").
4. Bật/tắt mục Sổ chủ nhiệm đặt ngay trên trang (không lưu), chưa đưa vào Cài đặt như spec US-18.
5. Xem trước chia theo nhóm mục (5 tờ), không đủ "12 trang"; số trang thật do trình duyệt chia khi in.
6. Học kỳ chia 18 + 17 tuần từ tuần 1 (hằng `SCHOOL_RULES.semesterWeeks`, cần đối chiếu kế hoạch năm học địa phương).
7. Bản xem trước nhập dùng danh sách thẻ thay bảng (chạy tốt cả 390-1920); báo cáo HS mục Kết quả ghi "Chưa có dữ liệu" tới M5.

### Giới hạn / việc cho người khác
- Chưa thử in ra máy in thật hay "Lưu PDF" thật (headless chỉ chụp màn hình); số trang lề dưới cần Chrome 131+.
- File CSV chọn bằng hộp thoại chưa test tự động (đã test bằng dán nội dung và test logic); kéo-thả chưa thử.
- Máy đã có dữ liệu mẫu cũ không có ghi chép mẫu cho tới khi "Nạp lại dữ liệu mẫu".
- Nếu người dùng gửi mẫu Sổ chủ nhiệm của trường thì cần chỉnh theo mẫu đó (hiện là mẫu đề xuất).

---

## M5 — Sổ theo dõi kết quả + học bạ số (route `/so-diem`)

**Lệnh:** `npm run dev` · `npm run build` · `npm test` · `npx tsc --noEmit` · `npm run lint`

### Đã làm
- Màn `/so-diem` (`src/components/gradebook/*`): chọn lớp (nếu có nhiều lớp; lớp bộ môn chỉ thấy môn mình dạy, không có tab phẩm chất/năng lực), 4 tab (Môn học, Phẩm chất, Năng lực chung, Năng lực đặc thù), 4 chip kỳ (Giữa HK1, Cuối HK1, Giữa HK2, Cuối năm). Môn mở sẵn = môn đã có dữ liệu mà còn ô thiếu.
- Môn học: mức T/H/C (nút 44px, phím T/H/C, bấm lại để bỏ chọn), điểm KTĐK số nguyên 0–10 chỉ ở kỳ/môn có KTĐK (đọc từ cấu hình; nhập "8,5", "11"... báo lỗi, không lưu), nhận xét nhanh không bắt buộc, tự lưu từng ô (dừng gõ 0,7s hoặc rời ô), Miễn (xác nhận, ghi chú tuỳ chọn, giữ dữ liệu cũ), đề chung của Sở (công tắc theo môn × kỳ, chỉ ở kỳ cấu hình cho phép, mặc định trống), thống kê chỉ số lượng (không xếp hạng, sắp STT), "Việc cần bổ sung" + lọc "Chỉ hiện em cần bổ sung", trạng thái trống "Bắt đầu nhập", ô "Hoàn thành chương trình tiểu học" (Có/Chưa, mặc định trống, ghi chú) ở kỳ Cuối năm lớp 5. Điện thoại: nhập từng em (Em trước/Em sau).
- Phẩm chất/năng lực: ô bấm-để-đổi trống → T → Đ → C → trống; "Đặt cả cột…" (chỉ ô trống, có số ô sẽ đặt); bảng thống kê số lượng.
- Xuất CSV cho học bạ số (cả lớp / môn đang chọn): UTF-8 BOM, CRLF, chống công thức (`'` trước = + - @), 14 cột, mỗi dòng = HS × nội dung × kỳ.
- Che kết quả: mức, điểm, nhận xét, thống kê, Có/Chưa hiện "•••", không nhập được; banner có chữ riêng cho Sổ điểm.
- Nối dữ liệu thật: Sổ chủ nhiệm mục "Tổng hợp kết quả" (chỉ số lượng, em đang học), thẻ "Kết quả" trong Hồ sơ HS, mục kết quả trong Báo cáo HS (theo khoảng HK1/HK2/cả năm). Bỏ nhãn "Sắp có" của Sổ điểm; CURRENT_MILESTONE = M5.
- Dữ liệu: Dexie v4 thêm bảng `results` (1 bản ghi/HS/kỳ) và `exemptions` (HS × môn); `settings.commonExamKeys`. SCHEMA_VERSION = 4; backup validator kiểm tra tham chiếu/trùng khoá/kiểu; file cũ (v1–v3) thiếu results/exemptions vẫn khôi phục (coi là rỗng). Xoá HS xoá kèm kết quả và hoàn tác trả lại; hoàn tác nhập danh sách dọn kết quả của em vừa thêm (không để bản ghi mồ côi).
- Cấu hình `tt27-tt89-lop5.json` thêm `commonExam`, `completion`, `exemptLabel`. Logic ở `src/lib/assessment.ts` (không hard-code số/quy tắc).
- Seed mẫu hư cấu: giữa HK1 cho 5A (mọi môn có mức, Toán/Tiếng Việt có điểm), 1 em Miễn Ngoại ngữ 1, vài ô cố ý để trống (Toán: 1 em thiếu mức+điểm, 1 em thiếu điểm; 1 ô phẩm chất, 1 ô năng lực), Khoa học cho 5B/5C. Cuối HK1 để trống.

### Kết quả kiểm tra (thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | 11 file, 268 test pass (mới: `src/lib/assessment.test.ts`, 46 test: điểm hợp lệ/lẻ, kỳ nào có KTĐK, patch + từ chối dữ liệu sai, Miễn, đếm thống kê, thiếu dữ liệu, đề chung, HTCT, tổng hợp Sổ chủ nhiệm, CSV, repository, sao lưu/khôi phục + file cũ + file sai) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass (route `/so-diem`) |
| Chrome headless (CDP, `next start -p 3305`, đã tắt) | 1280 và 500: không lỗi console, không tràn ngang. Ảnh ở `_workspace/06-screens/m5/` |

### Điểm lệch so với mockup/spec
1. Đề chung của Sở: công tắc nằm ngay trên màn Sổ điểm (mockup trỏ sang Cài đặt #de-chung); lưu trong `settings.commonExamKeys`. Lý do: GV đánh dấu đúng lúc nhập, ít bước hơn.
2. Thẻ phân bố điểm và chế độ "Cả năm" không làm (E21).
3. HTCT hiện thành thẻ riêng dưới bảng môn ở kỳ Cuối năm (mockup vẽ thay bảng).
4. Miễn áp cho mọi kỳ của môn (theo spec "HS × môn"), không theo từng kỳ.
5. Tablet/desktop < 1536px: cột thống kê rơi xuống dưới bảng để bảng đủ rộng.
6. "Đặt cả cột" dùng hộp thoại chọn cột + mức (mockup chỉ vẽ menu).

### Hạn chế / ghi lại
- Quy định TT27/TT89 vẫn "bản tạm, cần đối chiếu văn bản gốc" (kỳ có KTĐK từng môn, danh sách phẩm chất/năng lực, kỳ dùng đề chung đều trong JSON cấu hình).
- Em đã chuyển đi không hiện trong sổ/CSV/tổng hợp (hồ sơ cũ vẫn giữ dữ liệu đã nhập).
- Khoá phẩm chất/năng lực lưu theo tên; đổi tên trong cấu hình sau này sẽ làm dữ liệu cũ không hiện (cần bước chuyển).
- Chưa có test component UI; chưa kiểm axe/trình đọc màn hình; ảnh 500px do headless ép (CSS 390 theo cùng breakpoint). Định dạng CSV là định dạng chung, chưa theo phần mềm học bạ số cụ thể.
- Không sửa nội dung SGK/đáp án nào.

---

## M6 — Lịch dạy (route `/lich-day`)

**Lệnh:** `npm run dev` · `npm run build` · `npm test` · `npx tsc --noEmit` · `npm run lint`

### Đã làm
- Màn `/lich-day` (`src/components/schedule/*`, logic thuần `src/lib/schedule.ts`):
  - Lưới tuần Thứ Hai–Thứ Sáu × các tiết (số hàng và giờ tiết lấy từ `settings.periodTimes`, độ dài tiết `periodMinutes`; tiêu đề BUỔI SÁNG/BUỔI CHIỀU tính từ giờ >= 12:00). Đổi tuần ‹ ›, "Tuần này", `?tuan=N` mở thẳng một tuần (nút "Mở Lịch dạy" ở soạn giáo án dùng).
  - Màu theo môn luôn kèm tên môn bằng chữ; "Hôm nay" (cột có viền + chữ), "Đang diễn ra" (viền 3px + chip chữ), tiết đã qua: nền xám đặc `surface-muted`, không dùng opacity, chữ "Đã qua" kèm dấu tick; chỉ báo "Chưa gắn giáo án".
  - Thêm / sửa / xoá tiết (môn, lớp, phòng, ghi chú, lặp hằng tuần); loại "Họp, việc khác" không cần lớp (tên việc bắt buộc); tiết HĐTN có ghi chú ("Chào cờ", "Sinh hoạt lớp") hiện theo ghi chú.
  - Tiết lặp: khi sửa/xoá chọn "Chỉ tuần N" hoặc "Từ tuần N trở đi" (tách tiết lặp thành đoạn trước / riêng tuần này / đoạn sau). Kiểm tra xung đột ô (cùng thứ, tiết, tuần giao nhau) và báo rõ tiết nào đang chiếm. Mọi thao tác có "Hoàn tác" (toast).
  - Gắn giáo án vào tiết (lấy từ bảng giáo án M3: cùng lớp, môn, tuần, tiết của bài chưa gắn nơi khác); "Mở giáo án" từ hộp thoại; "Soạn giáo án mới cho tiết này" (chọn bài SGK trong tuần chưa soạn, hoặc tự nhập tên bài) tạo giáo án, gắn sẵn tiết rồi mở trang soạn. Tiết đã gắn ở trang soạn giáo án hiện ngược lên lịch (không có dữ liệu trùng: lịch đọc `lessonPlans[].periods[].slot`).
  - "Việc cần làm tuần này" (tiết chưa gắn giáo án theo môn + lớp, và số đã gắn/tổng), chú thích màu, "Chép lịch tuần N sang tuần N+1" (chỉ chép tiết riêng của tuần, không đè ô đã có; tiết lặp tự có sẵn). Tuần trống có màn "Chép lịch tuần trước sang / Thêm tiết đầu tiên".
  - Điện thoại (< 768px): xem theo ngày (5 nút ngày, mặc định hôm nay), mỗi tiết một thẻ; hộp thoại thành bottom sheet.
- Dữ liệu: **không thêm bảng mới**, mở rộng bảng `schedule` hiện có: `ScheduleSlot.fromWeek` (bắt buộc), `toWeek?`, `classId?` (họp/việc khác không thuộc lớp). Dexie **version 5** thêm chỉ mục `fromWeek` + nâng cấp: tiết cũ được gán `fromWeek = 1` (lặp hằng tuần). `SCHEMA_VERSION` = 5. Repository thêm `applyScheduleChange(change, plans?)` (thêm/sửa/xoá tiết + cập nhật tham chiếu giáo án trong MỘT giao dịch; lớp không tồn tại → không ghi gì).
- Sao lưu/khôi phục: validator kiểm `fromWeek` (1–60), `toWeek >= fromWeek`, `classId` (nếu có) phải tồn tại; **file cũ không có `fromWeek` vẫn khôi phục** (chuẩn hoá thành 1). Test có file cũ thật.
- Seed mẫu: tiết có `fromWeek: 1`, thêm "Họp tổ chuyên môn" (Thứ Sáu tiết 7, Phòng họp, không lớp).
- Trang chủ: thẻ "Lịch dạy hôm nay" lấy từ lịch thật theo tuần hiện tại (tiết lặp + tiết riêng của tuần, tiết họp không thuộc lớp), tên bài = giáo án đã gắn (bỏ gợi ý SGK "ước lượng"), thêm "Chưa gắn giáo án" cho tiết thiếu; bỏ nhãn "Sắp có" ở "Xem tất cả". `todaySchedule` trước tuần 1 không có tiết.
- Thẻ lớp (`/lop`): tiến độ chương trình dùng số bài **"Đã dạy" thật** (`programProgress`, cùng số với trang Giáo án) thay cho ước tính theo tuần; số tiết/tuần của lớp bộ môn chỉ đếm tiết đang có hiệu lực ở tuần hiện tại. Với dữ liệu mẫu số vẫn là 73/173 (42%) vì giáo án mẫu "đã dạy" được dựng khớp ước tính.
- Bỏ nhãn "Sắp có" của Lịch dạy (`nav.ts`), `CURRENT_MILESTONE` = M6, sửa chữ "sẽ có ở bản sau" ở trang soạn giáo án. `Switch` (dùng chung) cỡ chữ gợi ý 14px → 15px.

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 13 file, 305 test** (mới: `schedule.test.ts` 30 test, `db/schedule-repo.test.ts` 6 test, +1 test Trang chủ) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass (route `/lich-day`) |
| Chrome headless (CDP, `next start -p 3306`, đã tắt) | 1280 và 500: không lỗi console, không tràn ngang. Chạy thật các luồng: thêm tiết lặp rồi hoàn tác, sửa "Chỉ tuần này" (tuần sau giữ nguyên), xung đột ô, chép tuần, soạn giáo án mới từ tiết (mở trang soạn, tiết đã gắn trên lịch), xoá chỉ tuần này, thêm tiết họp không lớp. Ảnh ở `_workspace/06-screens/m6/` |

Test logic: tính tuần từ ngày (tuần 13 = 30/11–04/12, Chủ nhật, trước tuần 1, sau tuần 35), lặp tuần (mở/giới hạn, dữ liệu cũ thiếu `fromWeek`), xung đột (kể cả tiết lặp va tiết tương lai), sửa/xoá "chỉ tuần này"/"từ tuần này" (đầu, giữa, cuối khoảng) + hoàn tác trả đúng như cũ, trạng thái đã qua/đang diễn ra (ranh giới đúng phút, hôm trước/sau, tuần trước/sau, giờ chiều), chép tuần, gắn/đổi/bỏ gắn giáo án và từ chối giáo án khác lớp/môn/tuần, gỡ tham chiếu mồ côi, việc cần làm, nâng cấp Dexie 4→5, giao dịch ghi lịch + giáo án, sao lưu/khôi phục (cả file cũ và file sai).

Tương phản đo thật (công thức WCAG, màu token): tiết đã qua tên môn/lớp ink-900 trên xám đặc 15,5:1, "Đã qua" ink-700 8,4:1; tên môn trên ô màu: Toán 5,72, Tiếng Việt 7,29, Khoa học 5,60, Mĩ thuật 6,00, HĐTN 4,54, Họp 5,85; chữ lớp/bài ink-900 trên mọi nền màu >= 14,06; "Đang diễn ra" trắng/brand-600 5,14; tiêu đề cột hôm nay 8,22. Tối thiểu 4,54:1. Đo cỡ chữ trên trang thật (DOM): không chữ nào dưới 15px trong vùng lịch và hộp thoại (còn lại 14px là dải "Bạn đang xem dữ liệu mẫu" của khung app, không thuộc M6); không nút/ô nhập nào dưới 44px.

### Điểm lệch so với mockup/spec
1. **Không có bảng Dexie mới**: dùng lại `schedule` (thêm trường + chỉ mục + nâng cấp). Lý do: tiết lặp/tiết riêng cùng một khái niệm, tách bảng sẽ phải đồng bộ hai nơi; vẫn là version 5 và `SCHEMA_VERSION` 5 như yêu cầu.
2. Chữ ô tiết 15px (mockup 13px) theo yêu cầu chất lượng; vì vậy ô cao hơn mockup, trang Lịch dạy ở 1280x720 phải cuộn dọc (cao khoảng 1680px kể cả 3 thẻ phụ). Không ép vừa một màn hình.
3. Thẻ phụ (Việc cần làm, Màu theo môn, Lịch lặp lại) nằm DƯỚI lưới ở màn < 1536px, bên phải từ 1536px (như mockup rail-below).
4. Nút "Soạn giáo án" ở "Việc cần làm" mở trang Giáo án chung (chưa lọc theo tuần/môn); soạn riêng từng tiết dùng hộp thoại của tiết.
5. Lặp hằng tuần: không có ngày kết thúc do người dùng đặt (mặc định đến hết năm học); muốn dừng thì dùng "Xoá, từ tuần N trở đi".
6. Cài đặt năm học (ngày bắt đầu tuần 1, giờ tiết, ngưỡng vắng) **vẫn chưa sửa được**: spec cũ gắn với M6 nhưng không nằm trong yêu cầu lần này. Đã bỏ cờ `schoolYearSettings` trong `milestones.ts` và sửa chữ ở Cài đặt thành "chưa sửa được trong bản này". Cần người dùng quyết định có làm không.

### Hạn chế / ghi lại
- Không có kéo-thả tiết, không đổi thứ/tiết của tiết đã có (xoá rồi thêm lại); không có tiết thứ Bảy/Chủ nhật.
- Tiết lặp "chỉ một lần trong nhiều tuần" (ví dụ 2 tuần một lần) chưa có; dùng "Chép sang tuần sau".
- Chép tuần không chép giáo án đã gắn (giáo án thuộc từng tuần).
- Đổi lớp/môn của tiết thì giáo án đã gắn ở các tuần bị ảnh hưởng được bỏ gắn (giáo án vẫn còn).
- Giáo án mẫu của tuần hiện tại chỉ gắn cho lớp 5A và Khoa học 5B; các tiết còn lại hiện "Chưa gắn giáo án" là đúng thiết kế.
- Máy đã có dữ liệu mẫu cũ: sau nâng cấp tiết cũ vẫn dùng được nhưng không có "Họp tổ chuyên môn" mẫu cho tới khi "Nạp lại dữ liệu mẫu".
- Chưa chạy axe/đọc màn hình; chưa có test component UI; chưa thử ban đêm (chỉ chụp ngày). Không phát hiện nội dung SGK/đáp án sai.

---

## M7 — Thư viện học liệu (`/hoc-lieu`), Bài tập (`/bai-tap`), Cài đặt năm học

**Lệnh:** `npm run dev` · `npm run build` · `npm test` · `npx tsc --noEmit` · `npm run lint`

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **17 file, 365 test pass** (mới: `resources.test.ts`, `assignments.test.ts`, `school-year.test.ts`, `db/m7-repo.test.ts`; sửa fixture `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass (route `/hoc-lieu`, `/bai-tap`) |
| Chrome headless (CDP, `next start -p 3307`, đã tắt) | 1280 và 500: không lỗi console, không tràn ngang. Chạy thật: thêm link (link `javascript:` bị từ chối), tải tệp (6 MB và .exe bị từ chối, PDF nhỏ được lưu), chấm nhanh, "Đặt Đạt cho em chưa chấm", che kết quả, tạo bài từ giáo án, đổi ngày tuần 1 (Thứ Ba bị từ chối, Thứ Hai lưu và tuần hiện tại 16 → 15). Ảnh: `_workspace/06-screens/m7/` |

### Đã làm
- **Thư viện**: học liệu = link (http/https), ghi chú, hoặc tệp nhỏ. Lọc theo loại (chip có số), môn, tuần; tìm không dấu (tên, ghi chú, tên tệp, tên miền, môn, loại). Thẻ có khung ảnh giữ chỗ có nhãn P8/P9/P10. Mở (link mở thẻ mới `noopener`, chỉ khi bấm), Xem/Tải tệp, Đọc ghi chú, Gắn vào giáo án (bật/tắt từng giáo án, lưu ngay), Giao bài, Sửa, Xoá có Hoàn tác. Trạng thái tải/rỗng/không khớp/lỗi. Nhắc link trùng.
- **Tệp**: lưu trong IndexedDB (bảng `resourceFiles`), tối đa 5 MB/tệp, 50 MB tổng, chỉ nhận PDF/Word/PowerPoint/Excel/txt/ảnh (không html/svg/exe). Không tải lên dịch vụ nào. Giao diện và Cài đặt ghi rõ giới hạn.
- **Gắn vào giáo án**: thẻ "Học liệu" ở soạn giáo án (đã gắn + Mở/Gỡ, gợi ý cùng bài/cùng tuần chỉ từ thư viện của GV, nút "Gắn học liệu" mở bộ chọn có tìm). `LessonPlanRecord.resourceIds`.
- **Bài tập**: tab Cần chấm / Đã giao / Đã chấm / Nháp. Đến hạn thu hoặc "Đánh dấu đã thu" thì sang Cần chấm (không chữ "quá hạn"). Tạo/sửa (tên, lớp, môn, ngày giao, hạn thu, giáo án, học liệu, ghi chú), Lưu nháp / Đánh dấu đã giao, xoá + hoàn tác kèm kết quả chấm. **Chấm nhanh** (`/bai-tap?cham=mã`): mức Tốt/Đạt/Luyện thêm, nhận xét ≤200 ký tự, "Chưa nộp", "Đặt Đạt cho em chưa chấm" (không ghi đè), lọc "chỉ em chưa chấm", tự lưu từng dòng, "Đánh dấu đã chấm xong". Không điểm số, không xếp hạng. Che kết quả: mức và nhận xét hiện "•••", không chấm được. "Giao bài tập từ giáo án" (soạn giáo án) và "Giao bài" (thư viện) mở sẵn hộp tạo bài với tên bài, môn, phiếu. Trang chủ: thẻ "Bài chờ chấm" và "Bài tập cần chấm" dùng dữ liệu thật (bỏ số mẫu tĩnh).
- **Cài đặt năm học** (`school-year-form.tsx`, logic `lib/school-year.ts`, `repo.saveSchoolYear`): sửa ngày bắt đầu tuần 1 (phải Thứ Hai, đúng năm của năm học; ngoài tháng 8–giữa tháng 10 chỉ cảnh báo), giờ từng tiết (1–10 tiết, tiết sau phải bắt đầu sau khi tiết trước kết thúc), thời lượng 15–120 phút, ngưỡng 1–31. Bỏ tiết đang dùng trong Lịch dạy/giáo án bị chặn. Hiện trước ảnh hưởng (tuần hiện tại đổi từ… sang…, giáo án/lịch dời, điểm danh không đổi) và hỏi xác nhận khi đổi tuần 1. Ghi trong một giao dịch, kiểm tra lại ở repository.
- **Dữ liệu**: Dexie v6 (bảng `resources`, `assignments`, `submissions`, `resourceFiles`), `SCHEMA_VERSION` 6. Validator sao lưu kiểm tham chiếu (giáo án→học liệu, bài→lớp/giáo án/học liệu, chấm→bài/em/lớp/mức, link phải http(s)); file cũ thiếu 3 bảng mới và `resourceIds` vẫn khôi phục. Xoá học liệu gỡ khỏi giáo án/bài tập và hoàn tác trả lại cả tệp; xoá giáo án gỡ liên kết bài tập (giữ tên bài), hoàn tác nối lại (`restoreLessonPlan`); xoá HS xoá kèm kết quả chấm, hoàn tác trả lại; hoàn tác nhập danh sách dọn kết quả chấm của em mới. "Xoá/Nạp lại dữ liệu mẫu" dọn cả tệp.
- **Sao lưu và tệp**: `resourceFiles` KHÔNG nằm trong file sao lưu (nặng, và JSON không chứa nhị phân). Cài đặt > Dữ liệu cảnh báo số học liệu dạng tệp; bản xem trước khôi phục cũng báo. Khôi phục giữ tệp đang có của học liệu còn trong file, bỏ tệp mồ côi; học liệu thiếu tệp hiện "Chọn lại tệp".
- Seed mẫu hư cấu (đều gắn "Mẫu"): 8 học liệu (link `example.com`, phiếu dạng ghi chú, không tệp thật), 6 bài tập đủ 4 tab, kết quả chấm của 5A/5B. Bỏ nhãn "Sắp có" của Thư viện và Bài tập; `CURRENT_MILESTONE` = M7.

### Điểm lệch so với mockup/spec
1. Phiếu bài tập mẫu là ghi chú, không phải PDF (không có tệp thật để đính kèm).
2. Thêm tab "Nháp" (mockup chỉ có 3 tab) để "Lưu nháp" có chỗ hiển thị.
3. Mẫu số tiến độ = số bài đã nộp ("19/34 bài đã chấm · 1 chưa nộp"), mockup ghi /35 cố định.
4. Chấm nhanh dùng `?cham=mã` trong `/bai-tap` thay vì route riêng.
5. Lưới học liệu 4 cột từ 1536px (1280 là 3 cột) vì thanh bên 220px.
6. Loại "Link / Video" đặt tên "Link / Video / khác"; thêm nguồn "Ghi chú" (yêu cầu lần này).
7. Giờ trong ô giờ tiết dùng ô giờ gốc của trình duyệt (hiện AM/PM theo ngôn ngữ trình duyệt).

### Hạn chế / ghi lại
- Chưa có tìm kiếm toàn app (ô tìm ở thanh trên vẫn "sẽ có ở bản sau"); chưa xem trước ảnh thật của học liệu (không gọi dịch vụ ngoài).
- Đổi tên/lớp của lớp không ảnh hưởng bài tập (tham chiếu theo mã). Không có kéo-thả tệp ngoài hộp thoại (có kéo-thả trong hộp "Tải tệp").
- Mở/tải tệp lưu trong máy dùng Blob URL; chưa thử trên Safari/điện thoại thật; chưa chạy axe/đọc màn hình; chưa có test component UI (chỉ chạy tay qua CDP).
- Máy đã có dữ liệu mẫu cũ không có học liệu/bài tập mẫu cho tới khi "Nạp lại dữ liệu mẫu".
- Không phát hiện nội dung SGK/đáp án sai (M7 không soạn nội dung bài học).

---

## M8 — Báo cáo (`/bao-cao`), Bàn giao lên lớp 6 (`/lop/[maLop]/ban-giao`), Tìm kiếm toàn app (`/tim-kiem` + ô ở thanh trên)

**Lệnh:** `npm run dev` · `npm run build` · `npm test` · `npx tsc --noEmit` · `npm run lint`

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **20 file, 422 test pass** (mới: `handover.test.ts` 31, `search.test.ts` 18, `report-summary.test.ts` 8; sửa fixture `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass (route `/bao-cao`, `/tim-kiem`, `/lop/[maLop]/ban-giao`, `/lop/[maLop]/ban-giao/[maHs]`) |
| Chrome headless (CDP, `next start -p 3308`, đã tắt) | 1280 và 500: không lỗi console, không tràn ngang. Chạy thật: sửa phiếu + tự lưu, "Đánh dấu đã xong", che kết quả (•••, không sửa được), đặt hạn trong Cài đặt rồi thấy nhắc ở chuông Trang chủ, bỏ hạn, tìm bằng bàn phím (↓ ↓ Enter), trang kết quả. Ảnh: `_workspace/06-screens/m8/` |

### Đã làm
- **Báo cáo**: đúng mockup (6 thẻ lối vào: Giáo án — nút "In tuần N" nếu tuần này có giáo án; Sổ chủ nhiệm; Báo cáo một học sinh có chọn em; Học bạ số → Sổ theo dõi; Phiếu bàn giao; Danh sách lớp). Thêm dải **số liệu cả lớp** (sĩ số, điểm danh tháng, giáo án đã dạy, Sổ theo dõi, bài tập cần chấm, phiếu bàn giao) — chỉ số lượng, không tên em, không xếp hạng; chọn lớp nếu có nhiều lớp. Logic ở `lib/report-summary.ts`.
- **Bàn giao lên lớp 6**: danh sách phiếu (lọc Chưa soạn/Đang soạn/Đã xong, số lượng, hạn bàn giao, Xuất Excel = CSV, In cả lớp có chọn phạm vi), phiếu từng em (điền sẵn từ kết quả MỚI NHẤT từng môn trong Sổ theo dõi, sửa mọi ô, tự lưu nháp, gợi ý phẩm chất–năng lực mức "Tốt" bấm mới thêm, "Điền lại từ Sổ theo dõi" có Hoàn tác, HTCT chỉ đọc, trạng thái, Em trước/sau, in A4). Bản in ghi **nguồn số liệu** ("Chưa có kết quả cuối năm. Số liệu lấy từ kết quả mới nhất… (Giữa HK1)"). Đầu tờ lấy Tên trường/Phòng GD&ĐT từ Cài đặt. Môn được miễn ghi "Miễn". Em chuyển đi không có phiếu nhưng hồ sơ và phiếu đã có vẫn giữ (QĐ 18). Lối vào: menu "Thêm" của lớp 5 chủ nhiệm, menu "…" hồ sơ học sinh, thẻ ở Báo cáo (không thêm mục nav mới).
- **Hạn bàn giao**: ô ngày ở Cài đặt > Năm học (`#han-ban-giao`), mặc định trống = không nhắc. Có hạn: Trang chủ/chuông nhắc từ 30 ngày trước hạn nếu còn phiếu chưa xong (`config/handover.ts`).
- **Tìm kiếm**: ô ở thanh trên (≥2 ký tự, ≤8 dòng, ↑↓ Enter Esc, `/` và Ctrl K) + trang `/tim-kiem?q=` có nhóm Học sinh/Giáo án/Học liệu/Bài tập, nhóm rỗng vẫn hiện, "Tên gần giống". Không dấu, tô sáng phần khớp. Học sinh chỉ khớp theo tên/mã; KHÔNG khớp nhận xét, thẻ, cờ, SĐT, phụ huynh, lý do vắng, kết quả chấm. Đang che: không tìm trong "Điều chỉnh sau bài dạy" của giáo án. Học liệu mở thư viện đã lọc sẵn (`/hoc-lieu?tim=`). Chạy hoàn toàn trên máy.
- **Phụ huynh**: giữ trang "Sắp có", sửa chữ khớp mockup (tiêu đề, mô tả, nút "Mở danh sách học sinh" + "Về Trang chủ").
- **Dữ liệu**: Dexie v7 (bảng `handovers`), `SCHEMA_VERSION` 7, `settings.handoverDeadline`; validator sao lưu kiểm tra phiếu (em tồn tại, cùng lớp, id = mã em, trạng thái, mức, điểm) và hạn; file cũ thiếu `handovers` vẫn khôi phục. Xoá học sinh kèm phiếu, hoàn tác trả lại; hoàn tác nhập danh sách dọn phiếu. Seed mẫu: 2 phiếu (Khang đang soạn, Ngọc đã xong), đều gắn "Mẫu". `CURRENT_MILESTONE` = M8; bỏ nhãn "Sắp có" của Báo cáo.

### Điểm lệch so với mockup/spec
1. Báo cáo thêm dải số liệu cả lớp (mockup chỉ là lối vào; yêu cầu lần này có tổng hợp số liệu).
2. Mockup ban-giao.html/phiếu lệch nhau về trạng thái của Khang (đã xong / đang soạn); seed theo bản phiếu (Khang đang soạn, Ngọc đã xong).
3. Nút "Giáo án" ở Báo cáo mở bản in cả tuần của tuần hiện tại (app chưa có in "theo môn").
4. Mockup nhắc ví dụ hạn 15/07; app KHÔNG điền sẵn hạn nào.
5. Điểm KTĐK của phiếu có ở mọi môn có bài kiểm tra trong cấu hình (Tiếng Anh có ở cuối kỳ); kỳ không có KTĐK chỉ hiện ghi chú.
6. Thanh lưu bám đáy ở điện thoại cao 2 dòng (che bớt nội dung phiếu khi cuộn).

### Hạn chế / ghi lại
- Chưa in thật ra máy in/Lưu PDF thật (headless chỉ chụp màn hình); "In cả lớp" dựng các tờ rồi gọi hộp in, chưa thử 35 tờ trên máy in.
- Mẫu phiếu là mẫu đề xuất, cần so với mẫu của Phòng/Sở (câu hỏi mở 7). Mốc "30 ngày trước hạn" và "bắt buộc 4 nội dung" lấy từ mockup/US-21, chưa đối chiếu văn bản gốc QĐ 19.
- Tìm kiếm chưa khớp trong ghi chú chủ nhiệm hay nhận xét học sinh (cố ý, để an toàn khi chiếu). Học liệu không mở thẳng từng thẻ, chỉ lọc theo tên.
- Chưa test component UI (chạy tay qua CDP); chưa chạy axe/đọc màn hình.
- Không phát hiện nội dung SGK/đáp án sai (M8 không soạn nội dung bài học).


## Sửa lỗi QA (2026-12-24, theo `05-qa-report.md`)

| Mã | Trạng thái | Đã làm / lý do |
|---|---|---|
| S-01 | Đã sửa | `clearSampleData` chỉ xoá bản ghi có cờ `isSample` hoặc thuộc lớp/học sinh mẫu. Thêm cờ `isSample` (không đổi Dexie schema, không nâng SCHEMA_VERSION) cho điểm danh, lịch, nhận xét mẫu; dữ liệu mẫu cũ chưa có cờ vẫn xoá được qua lớp/học sinh mẫu + tiết "Họp tổ chuyên môn" mẫu. Lớp mẫu mà GV đã thêm học sinh/giáo án/bài tập thật thì giữ lớp (bỏ cờ mẫu). Học liệu thật + tệp được giữ; giáo án/bài tập thật không còn trỏ học liệu mẫu đã xoá. Chữ hộp thoại/ mô tả nói rõ "chỉ xoá mẫu". Test mới `src/lib/db/clear-sample.test.ts` (4 test: lớp thật + điểm danh + nhận xét còn nguyên; chỉ có mẫu thì sạch; mẫu cũ chưa cờ; lớp mẫu có HS thật được giữ). Sửa test `m7-repo.test.ts` vốn kỳ vọng hành vi cũ (xoá luôn học liệu thật). |
| S-02 | Đã sửa | `dashboard.tsx`: khối "Cần quan tâm" (tên, lý do, chữ cái ảnh đại diện) và thẻ "Phụ huynh" (tên, tên em, nội dung, chữ cái) dùng `Sensitive`/`useMaskResults`. Đo bằng trình duyệt thật với Che bật: 8 chuỗi bị QA nêu đều ẩn; tắt Che thì hiện lại (ảnh `trang-chu-che-1366.png`). |
| T-01 | Đã sửa | Lưới 1 cột thiếu `minmax(0,1fr)` làm thẻ phình ra (`book-page.tsx`, `notes-panel.tsx`) và thanh trên ở 768 rộng hơn 2px (`topbar.tsx`: ô tìm kiếm min 120px). Đo 390/768/1024 trên 16 trang: không còn tràn ngang. |
| T-02 | Đã sửa | Gốc lỗi: lưới `subject-panel` thiếu `minmax(0,1fr)` và các phần tử `sr-only` (absolute) trong bảng cuộn ngang làm rộng cả trang. Thêm `grid-cols-[minmax(0,1fr)]` và `relative` cho các khung `overflow-x-auto` của Sổ điểm. Bảng cuộn ngang trong khung ở 768. |
| T-03 | Đã sửa (còn ngoại lệ) | Token `caption` 12→14px, `body-sm` 14→15px, tiêu đề cột bảng 13→14px, `text-[13px]`→14, `text-[14px]`→15 trong mọi màn trừ trang đăng nhập; "Sắp có" ở thanh tab điện thoại 10→13px. Đo lại: ở 9 trang chính không còn chữ <14px ngoài bản in. Ngoại lệ: (a) nhãn phụ còn 14px (caption, tiêu đề cột bảng, nhãn thẻ thống kê); (b) giấy in/xem trước in (Sổ chủ nhiệm, giáo án, phiếu bàn giao: 11–13px theo khổ A4); (c) trang đăng nhập (chữ 11–12px "Sắp có" theo thiết kế kính). |
| T-04 | Đã sửa | `Modal` gắn `useFocusTrap` (Tab/Shift+Tab chạy vòng trong hộp thoại), `aria-modal="true"`, nhớ nút đã mở và trả focus khi đóng (Esc, Huỷ, X). Hook thêm tuỳ chọn `autoFocus/handleEscape/restoreFocus`. Đo thật: 7 lần Tab đều ở trong hộp thoại; Esc đóng và focus về đúng nút "Nạp lại dữ liệu mẫu". |
| T-05 | Đã sửa | `sourceNote`: "Bản tạm: cần đối chiếu với văn bản gốc Thông tư 27/2020/TT-BGDĐT và Thông tư 89/2026/TT-BGDĐT." Cài đặt > Giới thiệu bỏ "(M8, bản demo)" thành "(bản dùng thử)"; khung xem trước học liệu bỏ mã "P8/P9/P10" và "Ảnh tạm 320×180". Còn lại: khung ảnh giữ chỗ (P13...) có nhãn mã, theo thiết kế, chờ ảnh thật. |
| T-06 | Làm một phần | Đã làm: nhóm "Quy định nhà trường" (gom sĩ số tối đa + hạn bàn giao, có câu nhắc đối chiếu văn bản gốc), ô "Họ và tên đầy đủ (in trên hồ sơ)" (lưu `teacher.fullName`), nút "Sao lưu ngay", câu "Nên sao lưu mỗi tuần.", dòng "Muốn xem một em qua cả 4 kỳ: mở Hồ sơ học sinh" ở Sổ điểm. Chưa làm: trong "Quy định" của mockup còn "Mốc thủ tục chuyển trường", bảng chọn "Môn dùng đề chung của Sở" (đề chung vẫn đánh dấu ngay ở Sổ điểm), "Nhắc trước hạn (ngày)", "Mục trong Sổ chủ nhiệm", nút "Lưu cài đặt" chung (app lưu theo từng form), ghi chú cho mục "Bỏ Miễn" trong menu. Các mục này cần quyết định sản phẩm/số liệu quy định chưa xác minh. |
| N-01 | Đã sửa một phần | Breadcrumb 36→44px, tên lớp ở `/lop` thành vùng bấm 44px, link nội dòng ("Cài đặt", "Hồ sơ học sinh", tên bài trong bảng Giáo án, link giáo án ở Bài tập) mở rộng vùng bấm bằng `py-3 -my-3`. Ô tìm kiếm: nhãn bao ngoài 44px (ô nhập bên trong đo 42px, bấm vào nhãn là focus), giữ nguyên. |
| N-02 | Đã sửa | `validateBackup` từ chối `week1Start` không phải Thứ Hai (hoặc ngày không có thật); test mới trong `backup.test.ts`. |
| N-03 | Đã sửa | Ghi chép "Tiếp nhận em Đặng Phương Nhi…" dùng ngày cố định 05/10/2026 (đúng ngày em vào lớp) thay vì "58 ngày trước". |
| N-04 | Đã sửa | Hồ sơ HS: khi Che bật, "Gọi" và "Nhắn Zalo" là nút tắt không có `href` (không có số trong DOM); tắt Che mới có liên kết. |
| N-05 | Đã sửa | "Tên gần giống" chỉ khi không có kết quả giáo án/học liệu/bài tập, và so lệch 1 ký tự chỉ với từ ≥4 ký tự. Tìm "Khoa học" không còn gợi ý tên HS; test mới trong `search.test.ts`. |
| N-06 | Đã sửa | Dấu "—" trong bảng cấu hình Cài đặt đổi `ink-300` (3,24:1) sang `ink-600`. |
| N-07 | Đã sửa | `defaultPeriod(..., week)`: từ ~60% học kỳ (tuần 11/18) mở kỳ cuối của học kỳ; Sổ điểm truyền tuần hiện tại. 23/12 (tuần 16) mở "Cuối HK1". Test mới trong `assessment.test.ts`. |
| N-08 | Bỏ qua | Theo yêu cầu (đã ghi ở "Giới hạn": đăng nhập giả lập, dữ liệu vẫn nằm trên máy). |

Không đổi Dexie schema/SCHEMA_VERSION. Các cờ `isSample` thêm vào kiểu `AttendanceRecord`, `ScheduleSlot`, `CommentRecord` là trường tuỳ chọn, file sao lưu cũ vẫn đọc được.

Lệnh chạy lần này: `npx tsc --noEmit` (sạch), `npm test` (21 file, 429 test, pass), `npm run lint` (0 lỗi, 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js`), `npm run build` (pass). Ảnh: `_workspace/06-screens/fix/` (`trang-chu-che-1366`, `so-chu-nhiem-768/390`, `so-diem-768/390`, `hop-thoai-1366`, `cai-dat-1366`, `trang-chu-390`; hai ảnh `*-truoc` là trước khi sửa).

---

## M9 — Trắc nghiệm & Thi thử (`/bai-tap?muc=trac-nghiem`, `/bai-tap?muc=de-thi`, `/bai-tap/giao/[id]/lam-bai`…)

**Lệnh:** `npm run dev` · `npm run build` · `npm test` · `npx tsc --noEmit` · `npm run lint`

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **25 file, 478 test pass** (mới: `quiz-core.test.ts`, `quiz-data.test.ts`, `quiz.test.ts`, `db/quiz-repo.test.ts`; sửa kỳ vọng `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass (route mới: `/bai-tap/trac-nghiem/tao`, `/bai-tap/de/[id]`, `/bai-tap/de/[id]/in`, `/bai-tap/giao/[id]`, `/bai-tap/giao/[id]/lam-bai`) |
| Chrome headless (CDP, `next start -p 3302`, đã tắt) | Chạy thật: lọc đề, tạo bài (chọn ngẫu nhiên, thay câu, bỏ câu), giao lớp, làm bài, tải lại giữa chừng (còn bản lưu tạm, "Tiếp tục"), nộp, kết quả, Che kết quả, đề thi thử có đồng hồ, in 3 kiểu, hồ sơ HS, tìm kiếm. Không lỗi console, không tràn ngang ở 1280/1440/768/390. Ảnh: `_workspace/06-screens/quiz/` (01–24) |

### Đã làm (theo yêu cầu 1–8)
1. **Bài trắc nghiệm**: trang Bài tập có thanh chuyển mục Bài tập / Bài trắc nghiệm / Đề thi thử (không thêm mục sidebar). `/bai-tap/trac-nghiem/tao`: tên, môn, chọn bài/chủ đề (có "chọn cả chủ đề"), số câu (mặc định 10, 1–50), chọn ngẫu nhiên rải đều giữa các bài, xem trước từng câu kèm đáp án và giải thích (tắt được), Thay câu / Bỏ / Thêm một câu, Lưu hoặc Lưu và giao. Sửa, xoá (Hoàn tác), in. Giao cho lớp có hạn nộp tuỳ chọn.
2. **Đề thi thử**: 24 đề, lọc môn và kỳ, số câu, thời lượng, phạm vi; đề `practiceOnly` có cảnh báo "Chỉ luyện tập, không tính điểm kiểm tra". Mở đề, giao lớp, in.
3. **Làm bài trên màn hình** (`/bai-tap/giao/[id]/lam-bai?hs=`): chọn em ở trang thống kê (có ô gõ tên/STT + Enter), mỗi lần một câu, chữ 22px/20px, nút chọn cao 56px, phím A–D và mũi tên, đồng hồ (đề thi thử đếm ngược, hết giờ tự nộp; tắt được), lưu tạm vào localStorage mỗi giây (tải lại vẫn tiếp tục), không hiện đáp án trước khi nộp, xác nhận khi còn câu trống. Sau nộp: điểm, số đúng/sai/bỏ trống, từng câu kèm giải thích. "Cho làm lại" có Hoàn tác.
4. **Chấm và lưu**: Dexie **v8** (`quizzes`, `quizAssignments`, `quizAttempts`), `SCHEMA_VERSION` 8. Validator sao lưu kiểm tra đủ tham chiếu (lần giao → lớp, bài làm → lần giao/em/lớp, id = lần giao + em, đúng ≤ tổng = số câu của lần giao, đáp án A–D thuộc đề). File cũ thiếu 3 bảng vẫn khôi phục; file hỏng bị từ chối và dữ liệu cũ giữ nguyên. Điểm = đúng / tổng × 10 nguyên 0–10, làm tròn thường, đặt ở `src/config/quiz.ts` (`QUIZ.scoring.rounding`: nearest | up | down), UI ghi "cần đối chiếu quy định của trường". `practiceOnly`: chỉ hiện tỉ lệ đúng; bài tự tạo của môn không có KTĐK (Mĩ thuật) cũng coi là chỉ luyện tập.
5. **Thống kê** (`/bai-tap/giao/[id]`): số em đã làm, tỉ lệ đúng từng câu, "Nên ôn" (từ 2 em làm và ≥50% sai, đổi ở config), danh sách em chưa làm; danh sách em theo STT, không xếp hạng, không so sánh. Hồ sơ HS > tab Kết quả: "Bài trắc nghiệm đã làm". Che kết quả: ẩn điểm/số câu đúng/đúng-sai ở trang làm bài, thống kê, hồ sơ HS.
6. **In** (`/bai-tap/de/[id]/in?giao=`): bản đề (không đáp án), đáp án + giải thích, phiếu trả lời; CSS A4 tái dùng `.paper` của giáo án; đầu tờ lấy tên trường từ Cài đặt. Bản in KHÔNG chứa tên hay kết quả học sinh nên không cần che.
7. **Tìm kiếm**: nhóm mới "Trắc nghiệm" (bài đã soạn + 24 đề theo tên/môn/kỳ), ở trang `/tim-kiem` và ô gợi ý. Chỉ tên, môn, số câu, thời lượng; không bao giờ khớp hay hiện kết quả HS (có test).
8. **Thiết kế**: token màu, chữ ≥15px, vùng bấm ≥44px, `Modal` đã sửa focus trap, route nằm trong `(app)`. Dữ liệu nạp: `src/data/quiz/*.json` (bản sao nguyên văn, không sửa); ngân hàng 270 KB chỉ import ở các trang trắc nghiệm.

### Điểm lệch / quyết định
- Giữ dữ liệu ở `src/data/quiz/` (cạnh `src/data/curriculum/`), không phải `src/config/`.
- Lần giao lưu **bản chụp danh sách câu** (đổi/xoá bài gốc không làm lệch kết quả). Một em chỉ có một bài làm mỗi lần giao; làm lại thì xoá bài cũ (có Hoàn tác).
- Bản lưu tạm khi đang làm nằm ở localStorage của máy (không vào file sao lưu; xoá khi nộp).
- Không seed dữ liệu mẫu trắc nghiệm (3 bảng mới rỗng ở dữ liệu mẫu). "Xoá dữ liệu mẫu" dọn lần giao/bài làm có cờ mẫu hoặc thuộc lớp mẫu; lần giao do GV tạo (không cờ mẫu) giữ cả lớp mẫu chứa nó, theo đúng quy tắc cũ.
- Không xáo trộn thứ tự đáp án (giữ A–D như ngân hàng); thứ tự câu theo bài.
- Chữ trên băng "Đang che kết quả" còn nói về "mức và nhận xét chấm bài" (chưa cập nhật cho điểm trắc nghiệm).

### Hạn chế
- Chưa in thật ra máy in/PDF (chỉ chụp màn hình và media print); chưa thử bàn phím ảo của máy tính bảng thật; chưa chạy axe/đọc màn hình; chưa có test component UI (kiểm tra tay qua CDP).
- Hết giờ tự nộp dựa trên giờ máy; nếu máy ngủ lâu, lúc mở lại sẽ nộp ngay.
- Mức NB/TH/VD chỉ hiện trong xem trước của GV, chưa lọc theo mức khi tạo bài.

### Câu nghi ngờ (không tự sửa, chuyển curriculum-analyst)
- `tv5-t2-b23-q2` ("Câu nào viết hoa đúng để thể hiện sự tôn trọng?"): lựa chọn A và D giống hệt nhau ("Chúng em kính yêu bác hồ."). Đáp án B vẫn duy nhất đúng nhưng nên đổi một trong hai lựa chọn trùng. Test dữ liệu ghi nhận đây là ngoại lệ duy nhất (`KNOWN_DUPLICATE_OPTIONS`).
- Test tự tính lại 23 câu Toán dạng "a ± × : b" đều khớp đáp án. Các câu trong mục 5 của `question-bank-README.md` (Tiếng Việt chưa đối chiếu thân bài SGK, câu Toán nhiều bước, ước lượng đời thực) vẫn cần giáo viên rà; chưa kiểm được bằng máy.
- Quy tắc làm tròn điểm vẫn chờ văn bản gốc TT27/TT89 (đang `provisional`).

---

## Gỡ bàn giao lớp 6 (2026-12-25, theo yêu cầu GV)

Lý do: app chỉ dành cho tiểu học theo chương trình Việt Nam, không có bàn giao lên lớp 6.

### Đã gỡ
- **Route/trang/code**: `src/app/(app)/lop/[maLop]/ban-giao/**` (danh sách + `[maHs]`), `src/components/handover/**`, `src/lib/handover.ts` + `handover.test.ts`, `src/config/handover.ts`.
- **Liên kết/nút**: mục "Bàn giao lên lớp 6" trong menu roster (`roster-page`), "Phiếu bàn giao lên lớp 6" trong menu hồ sơ HS (`profile-page`), thẻ + thống kê "Phiếu bàn giao" ở Báo cáo (`reports-page`, `report-summary.ts`), nhắc hạn bàn giao ở Trang chủ (`dashboard.ts`), nội dung băng "Đang che kết quả" riêng trang bàn giao (`mask-toggle`), `FEATURE_MILESTONE.handover` và tên M8 (`milestones.ts`), comment CSS `globals.css` (lớp `.print-only` giữ vì dùng chung).
- **Cài đặt**: bỏ form "Hạn bàn giao học sinh lên lớp 6" và chữ "phiếu bàn giao" ở phần in.
- **Dữ liệu**: bỏ `HandoverRecord`/`HandoverStatus`/`AppData.handovers`/`Settings.handoverDeadline` (`types.ts`), `saveHandover`/`deleteHandover`, `handovers` trong snapshot xoá/hoàn tác HS, nhập/xoá mẫu, đếm khôi phục (`repository.ts`), `buildHandovers` (`seed.ts`), bảng trong `TABLE_NAMES`/lớp Dexie.
- **Giữ nguyên**: Hồ sơ HS, báo cáo HS (nhận xét/kết quả học kỳ), trạng thái chuyển đi/ra khỏi lớp, Sổ chủ nhiệm, Sổ theo dõi kết quả.

### Dữ liệu người đang dùng (an toàn)
- `SCHEMA_VERSION` 8 → 9; Dexie `version(9).stores({ handovers: null })` (Dexie xoá bảng) kèm `upgrade` bỏ `handoverDeadline` khỏi Cài đặt. Các bảng khác không đụng tới. Phiếu bàn giao đã soạn (nếu có) bị mất theo bảng: đây là hệ quả của yêu cầu bỏ tính năng; GV nên sao lưu trước nếu muốn giữ file cũ (file cũ vẫn khôi phục được, phần bàn giao bị bỏ qua).
- Sao lưu: file cũ có `data.handovers` và/hoặc `settings.handoverDeadline` vẫn khôi phục được (hai phần này bị bỏ qua, không báo lỗi, kể cả khi dị dạng); phần còn lại vẫn kiểm tra đầy đủ nên file hỏng vẫn bị từ chối. `BackupSummary`/`RestoreResult` không còn trường `handovers`.
- URL `/lop/.../ban-giao` cũ nay trả 404 "Không tìm thấy trang này".

### Tài liệu
`00-status.md`, `01-spec.md`, `03-design.md`, `03-mockups/README.md` có ghi chú "đã bỏ 2026-12-25" (giữ lịch sử quyết định). Gỡ `03-mockups/ban-giao.html`, `ban-giao-phieu.html` và liên kết/thẻ tới chúng trong `index.html`, `lop-hoc.html`, `bao-cao.html`. `cai-dat.html` còn ô hạn bàn giao (mockup cũ, đã ghi chú không làm theo).

### Kiểm tra (kết quả thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass (lần đầu báo lỗi do `.next/dev/types` cũ còn tham chiếu route đã xoá; đã xoá thư mục sinh tự động đó) |
| `npm test` | 24 file, **450 test pass**. Giảm từ 479 (suy ra: 450 + 31 test `handover.test.ts` + 1 test bàn giao riêng trong `report-summary.test.ts` - 3 test mới); thêm 3 test mới trong `backup.test.ts` (file cũ có bàn giao vẫn khôi phục; phần dị dạng bị bỏ qua nhưng file hỏng khác vẫn bị từ chối; nâng cấp Dexie 8 → 9 xoá bảng, giữ dữ liệu) |
| `npm run lint` | 0 lỗi, 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass; không còn route `/lop/[maLop]/ban-giao` |
| `grep -ri "ban-giao\|bàn giao\|handover\|lớp 6" src` | Chỉ còn migration v9 trong `dexie-db.ts`/`backup.ts`/`types.ts` (comment giải thích) và test của migration/khôi phục file cũ |
| Chrome headless (CDP, `next start -p 3303`, đã tắt) | /, /lop, /lop/5a, hồ sơ HS (cả menu thao tác), /cai-dat, /bao-cao: không còn chữ "bàn giao"/"lớp 6", 0 liên kết `ban-giao`, 0 lỗi console; IndexedDB mới ở v9 không có bảng `handovers`; `/lop/5a/ban-giao` ra 404. Ảnh: `_workspace/06-screens/no-handover/` |

Chưa kiểm tra: nâng cấp trên một trình duyệt đã có dữ liệu v8 thật (chỉ có test Dexie 8 → 9 bằng fake-indexeddb).

## Giao diện tối toàn app (2026-12-25, theo `03-design-dark.md`)

Yêu cầu GV: chọn "Đêm" (hoặc "Tự động" lúc 18:00-05:59) thì TOÀN app tối, không chỉ banner đom đóm.

### Đã làm
- **Cơ chế**: `html[data-theme="dark"]` trong `@media screen` (`globals.css`) đổi biến `--color-*`, `--shadow-*`, `--sp-app-bg`, `--sp-focus`, `--sp-game-card`; `color-scheme: dark`. Bản in luôn dùng token sáng.
- **Không nháy**: script trong `<head>` (`lib/theme.ts: themeInitScript`) đặt `data-theme` + `theme-color` trước khi vẽ; `<html suppressHydrationWarning>`. `components/theme-sync.tsx` (đồng hồ `useNow` + `useBannerMode`) đổi lại khi bấm nút, qua mốc 18:00/06:00, đổi giờ máy; chuyển mượt 200 ms (`.sp-theme-anim`, tắt khi reduced-motion). `data-daypart` của banner/đăng nhập giữ nguyên. Khoá `sprout.bannerMode` giữ nguyên (`THEME_MODE_KEY`).
- **Token mới**: `app`, `surface-raised`, `bar`, `brand-fill-hover`, `success/sky/violet/warning/danger/teal/pink-fill`, `ink-fill`, `ink-fill-weak` (giá trị sáng = màu đang dùng, giao diện sáng không đổi).
- **Nền nút đặc + chữ trắng** chuyển sang `*-fill`: `hover:bg-brand-fill-hover` (primitives, sidebar, search, student-results), `SELECTED_TONE`, nút Có/Chưa (subject-panel), `.att-row .b-*`, `bg-danger-fill` (nút Xoá, badge topbar), chấm môn `lib/subjects.ts`, công tắc mask, thanh ngân sách tiết, thanh/vòng tiến độ (`bg-bar`, `stroke-bar`).
- **Đảo sáng** (khai báo lại token sáng): `.paper` (mọi tờ in/xem trước in), `#sp-login`, `.theme-light`. Trang đăng nhập giữ nguyên khi html tối.
- **Logo**: `.sp-logo`/`.sp-mark` đặt trong viên sáng `#f2f8f4` khi tối; nhánh `onDark` đổi `bg-white/92` thành `#f2f8f4`.
- **Nút banner đêm** viết cứng `#115229`; nút Đêm ở topbar kiểu riêng (nền `surface-muted`, chữ `leaf-300`); tooltip "Giao diện: Tự động (đang sáng/tối)...".
- **Màu cố định -> token**: `#fff` trong `.class-card/.menu/.sticky-bar/.prof-head/.att-btn/.sub-btn`; `bg-white/70`, `bg-[#eef8f0]/85`, `bg-white/50`; `accent-[#1f7d47]` -> `accent-brand-600`; `hover:bg-black/10`; `border-[#b9d0ee]` -> `border-brand-400`; lớp phủ menu `bg-ink-900/40|45` -> `bg-black/*`; `to-white` -> `to-surface`; `<mark>` tìm kiếm chữ cố định `#0f1b33` trên `leaf-200`.
- **Ảnh minh hoạ**: `/placeholders/p03-*` (linh vật) là PNG nền trong suốt, đẹp trên nền tối; các ô "Chưa có ảnh" dùng `surface-alt` + sọc tối. Không phải bọc viên sáng.
- **Nhãn**: "Giao diện Trang chủ" -> "Giao diện" (nút topbar, tooltip, Cài đặt: Tự động/Ngày/Đêm + mô tả áp dụng toàn app).
- **Mức "Chưa hoàn thành/cần hỗ trợ"** thống nhất xám (`config/assessment/index.ts` `TONE_CLASSES.support` = `bg-surface-muted text-ink-900`), không cam/đỏ.
- **Nút "Vào xem thử, không cần tài khoản"** trên `/login` (yêu cầu thêm): nút phụ `lg-btn2`, cao 48px, kèm chữ "Dữ liệu chỉ lưu trên máy này"; gọi `signInAsGuest` (`lib/client/session.ts`, cùng cơ chế phiên với demo@sprout.vn) rồi vào `/`. Để vẫn vừa 1 màn hình 1366x768 (scrollHeight = 768), rút câu giải thích demo và chuyển "Điền tài khoản demo" thành liên kết ngay trong câu (bỏ dòng "không gửi dữ liệu đi đâu" và hiển thị mật khẩu demo ở đó; vẫn có ở nút điền sẵn). Test: `lib/client/session.test.ts`.

### Lệch so với tài liệu thiết kế
- Dùng `ink-fill` cho "Vắng chung" và `ink-fill-weak` cho "chưa nhập" đúng tài liệu; `violet-600` (nút "Bắt đầu chơi" tắt ở Trang chủ) chỉ đổi ở tối (`#7457e8`).
- Viên logo giữ padding 6/10 chỉ khi tối, nên logo sidebar cao hơn vài px lúc tối (sidebar vẫn vừa).
- teal-fill/pink-fill chưa dùng ở đâu (chấm môn dùng `-fill`), giá trị theo tài liệu.
- Chưa làm logo đảo màu (cần file từ GV).

### Kiểm tra (kết quả thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | 26 file, 466 test pass (mới: `theme.test.ts` chế độ x giờ + script `<head>`, `session.test.ts`) |
| `npm run lint` | 0 lỗi, 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass |
| Chrome headless (CDP, `next start -p 3304`, đã tắt) | 26 route (app + đề/giao bài/làm bài + 404 + login) x sáng/tối x 1366 và 768 = 104 ảnh, `_workspace/06-screens/dark/`; không tràn ngang; 0 lỗi JS |
| Quét màu tính toán (script trong trang) | Chế độ tối: 0 phần tử chữ dưới 4,5:1 (3:1 cho chữ lớn); chỉ viên logo sáng nằm ngoài "đảo sáng". Chế độ sáng: 1 chữ cũ `text-warning-700` trên băng xanh ở Cài đặt = 4,26:1 (có từ trước, chưa sửa) |
| Trạng thái | hộp thoại, ô nhập lỗi, menu "...", thông báo, toast, tab bar mobile, đổi Đêm→Tự động→Ngày trực tiếp (giữ vị trí cuộn, `theme-color` đổi): ảnh `dark-state-*.png` |

### Hạn chế
- Chưa giả lập đồng hồ qua mốc 18:00/06:00 (chỉ có test logic và kiểm đổi bằng nút).
- Ảnh chụp ở 1366 và 768; chưa chụp đủ 390/1024/1440 cho mọi route (chỉ Trang chủ 390 + login).
- Disabled ("Bắt đầu chơi") có độ tương phản thấp theo kiểu nút tắt.
- Ô chọn ngày/giờ của trình duyệt dựa vào `color-scheme: dark`; nên mắt xem lại trên Safari/Firefox.

## Linh vật 3D (2026-12-25)

### Hướng làm (đã đổi một lần)
Bản đầu ghép khối hình học bằng Three.js không giống ảnh gốc nên đã bỏ (xoá `turtle-model.ts`, `firefly-model.ts`). Bản hiện tại là "con rối 2.5D": dùng chính hai ảnh `public/placeholders/p03-linh-vat-*.png` làm texture, tách thành các lớp PNG mềm, dựng lưới mịn có bản đồ độ sâu theo vùng rồi cho từng lớp cử động riêng bằng Three.js.
- **Dựng lớp (offline)**: `_workspace/mascot3d-build/` (Python: pillow, numpy, scipy). Chạy `python build_layers.py` → ghi `public/mascot3d/{turtle,firefly}.json` + 10 + 15 lớp PNG (tổng ~485 KB). Không ghi đè hai PNG gốc (vẫn là ảnh dự phòng). Gồm: khử viền sáng, lấp phần bị che bằng màu khuếch tán, tách đốm sáng mắt, mi mắt đúng màu da/đầu, dựng lại đáy bụng đom đóm thành quả trứng (ảnh gốc bị thanh ngang cắt), cánh phải đom đóm là bản lật gương của cánh trái (cánh phải gốc bị rách), xoá quầng tối hình bầu dục.
- **Rùa**: thở phập phồng, đầu nhún/nghiêng có trễ nhịp, chớp mắt ngẫu nhiên (có chớp đôi), con ngươi + đốm sáng liếc theo chuột, thỉnh thoảng giơ một chân vẫy, nghiêng khối theo chuột. Bấm: ngồi lấy đà, nhảy, tiếp đất bẹp, nảy nhỏ.
- **Đom đóm**: bay số 8, cánh vỗ ~9.3 Hz (xoay trục dọc + bóng chuyển động mờ), râu đung đưa trễ nhịp (lò xo), chớp mắt, bụng nhấp nháy không đều + quầng sáng additive, 18 hạt sáng trôi. Bấm: sáng bừng và bay một vòng nhỏ có xoay.
- Các nhịp dùng chu kỳ vô tỉ, lò xo giảm chấn thấp (có nảy). Mọi pha được test là nằm trong khung (xem `puppet.test.ts`).

### Tệp
`src/components/mascot3d/`: `mascot-motion.ts` (logic thuần), `puppet.ts` (manifest, độ sâu, dựng lưới), `puppet-rig.ts` (áp tư thế), `mascot-scene.ts` (Three, vòng lặp, dọn dẹp), `mascot-canvas.tsx` (`<MascotCanvas kind className animated alt onReady>`), `banner-mascot.tsx` (nối Trang chủ), `mascot-preview.tsx`; `src/app/linh-vat-3d/page.tsx` (trang xem thử, `noindex`, không có liên kết từ menu; xem được không cần đăng nhập).
Nâng cấp sau này: thay PNG/ manifest trong `public/mascot3d/` (hoặc dựng lại bằng script) là đủ; component không phụ thuộc nội dung. Có thể thay bằng .glb bằng cách viết một `kind` mới trong `mascot-scene.ts`.

### Nối vào Trang chủ
`dashboard.tsx` dùng `<BannerMascot daypart>` thay hai `<Placeholder>`: PNG hiện ngay (CSS ngày/đêm như cũ), `three` nạp lúc rảnh (`requestIdleCallback`, tối đa 1.5s) rồi canvas hiện dần (320ms) và PNG mờ đi cùng khung. Chỉ mount linh vật đúng buổi; đổi Tự động/Ngày/Đêm hoặc qua mốc giờ → đổi key, dọn WebGL cũ. Canvas tràn 10% mỗi cạnh ngoài khung bố cục (`OVERSCAN`), `pointer-events:none` (chỉ khung bố cục nhận bấm, không chặn nút), không `tabindex`, `aria-hidden`; PNG giữ `alt`. Ban đêm đom đóm to hơn ~40% (khung 96→134px / 140→196px bằng lề âm trong `globals.css`, lớp `.sp-banner-mascot`, chiều cao banner không đổi).
Sửa kèm: tên bài trong thẻ "Bài tập cần chấm" tối đa 2 dòng + `title`; thanh bên trái: nhãn "Sắp có" không còn đè chữ "Phụ huynh" (chữ được xuống dòng, nhãn `shrink-0`).

### Hiệu năng / an toàn
Three nằm chunk riêng ~567 KB (gzip ~140 KB), chỉ tải ở Trang chủ sau ~vài trăm ms; 8 trang khác (/lop, /bai-tap, /giao-an, /hoc-lieu, /bao-cao, /cai-dat, /lich-day, /so-diem) không tải. ~30fps, pixelRatio ≤ 2, dừng khi tab ẩn / ngoài màn hình, `prefers-reduced-motion` → 1 khung tĩnh, lỗi WebGL/tải lớp/mất context → hiện lại PNG. Điều hướng Trang chủ↔Lớp học 8 lần + đổi ngày/đêm 16 lần: tạo 14 context, còn sống 1, không có cảnh báo WebGL.

### Kiểm tra (kết quả thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | 28 file, 508 test pass (thêm `mascot-motion.test.ts`, `puppet.test.ts`) |
| `npm run lint` | 0 lỗi, 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm run build` | Pass |
| Chrome headless (cổng 3305, đã tắt; SwiftShader) | Trang chủ ngày + đêm ở 1920/1440/1366/1280/768/390: không tràn ngang, không che chữ (đo bằng Range), nút "Xem lịch dạy hôm nay" bấm được, 0 phần tử focus được trong linh vật. Ảnh: `_workspace/06-screens/mascot3d/trang-chu-*`, chuỗi khung `idle-*`, `click-*`, `mouse*`, `small-*` (3x) |

### Chưa đẹp / hạn chế
- Phần thân dưới chân rùa bị nhấc lên là màu khuếch tán (mờ), không phải vẽ lại yếm; chân vẫy khoảng 0.35–0.5 rad nên chỉ lộ ít. Lúc chớp mắt giữa chừng, mi rùa trông hơi mờ/nhợt. Còn vài pixel vụn nhỏ cạnh chân ở một số pha.
- Ảnh gốc 400px nên phóng to hơn ~250px sẽ mềm. Đom đóm: viền sáng lục quanh đầu còn nhẹ (là ánh viền của ảnh gốc); lớp nền bụng ước lượng màu nền xanh đậm cố định, trên nền sáng hơn có thể thấy quầng rất mờ.
- Chữ "Phụ huynh" ở thanh bên (1366x768 có thanh cuộn) giờ xuống 2 dòng.
- Chưa kiểm trên GPU thật / máy yếu; headless chạy bằng phần mềm.

## Tối ưu mã trước khi đẩy (25/12/2026)

Phạm vi: phần trắc nghiệm và nút giao diện. Không đổi dữ liệu câu hỏi.
- **Sửa lỗi:** `source-page.tsx` giữ cờ `giveClosed` thừa nên đóng hộp "Giao cho lớp" rồi bấm lại không mở được. Bỏ cờ, trạng thái mở chỉ theo `?giao=1`. Đã bấm thử trên trình duyệt: mở, Huỷ, mở lại, giao xong chuyển sang trang thống kê.
- **Gộp trùng lặp:** `GiveModal` tự lưu, nạp lại và chuyển trang (trước đây viết ở hai nơi); `sectionCrumb`, `pillClass` trong `quiz/bits.tsx`; `useThemeButton` trong `theme-toggle.tsx`; `isChoice` dùng chung cho `repository.ts` và `backup.ts`.
- **Bớt tính thừa:** chuẩn hoá tên một lần cho mỗi em khi tìm; danh sách em chưa làm không còn dò lồng nhau; gợi ý tên bài dùng `getLesson`.
- **Bỏ mã không dùng:** `getQuestion`, `questionsOfSubject`, `EXAM_SCORING`.
- **Đã đo, giữ nguyên:** mỗi trang tải khoảng 290–300 KB JS nén; ngân hàng câu hỏi chỉ có ở trang cần câu hỏi.

## Trang Phụ huynh (`/phu-huynh`) và sửa lỗi QA lượt 2 (2026-12-25)

### Đã làm
- **Danh bạ** (`?muc=danh-ba`): em đang học theo lớp, tìm không dấu theo tên em, tên phụ huynh, số điện thoại; lọc "Chưa có số"; sửa nhanh người liên hệ (có Hoàn tác); Gọi (`tel:`), Zalo (`https://zalo.me/…`), "Ghi lại trao đổi". Số mặc định che 3 số giữa, bấm mắt để hiện 30 giây.
- **Sổ liên lạc** (`?muc=so-lien-lac`): giáo viên tự ghi (ngày, hình thức, nội dung, cần theo dõi, ngày hẹn); lọc theo em và "Cần theo dõi"; đánh dấu xong, sửa, xoá đều có đường lui.
- **Mẫu tin nhắn** (`?muc=mau-tin`): 8 mẫu (4 gửi chung, 4 gửi riêng) trong `src/config/parent-templates.ts`; điền chỗ trống, sửa tự do, sao chép. Trình duyệt chặn sao chép thì tin được bôi đen sẵn. Mẫu không bao giờ lấy điểm, mức, nhận xét, ghi chú.
- App không gửi tin, không có "đã gửi/đã xem", không đếm số lần liên lạc giữa các em.
- Hồ sơ học sinh (tab Phụ huynh) có 3 lần trao đổi gần nhất; thẻ Phụ huynh ở Trang chủ dùng dữ liệu thật; thanh bên bỏ "Sắp có".

### Dữ liệu
Bảng mới `parentContacts` (Dexie v10, chỉ thêm bảng; `SCHEMA_VERSION` 10): `{ id, classId, studentId, date, method: call|zalo|meeting|other, text, followUp?: { dueDate?, doneAt? }, createdAt, updatedAt, isSample? }`. Có trong sao lưu, khôi phục, xoá học sinh + hoàn tác, hoàn tác nhập danh sách, xoá dữ liệu mẫu. File sao lưu cũ thiếu bảng → coi như rỗng.

### Quyết định tự chọn
- Bảng riêng, không gộp vào ghi chép chủ nhiệm, vì Sổ chủ nhiệm in các ghi chép đó ra giấy.
- "Che kết quả": ẩn cả Sổ liên lạc và phần soạn tin; danh bạ vẫn hiện tên em, tên phụ huynh; số thành "•••", Gọi/Zalo không còn link. Hộp thoại đang mở ẩn ô nhập nhưng giữ chữ đang gõ.
- Xoá dữ liệu mẫu: em mẫu đã có trao đổi do giáo viên tự ghi thì giữ em và lớp.

### Lỗi QA lượt 2
- **S2-01**: `saveQuizAttempt`, `restoreQuizAttempt`, `restoreQuizAssignment` kẹp `elapsedSeconds`; khi khôi phục, số ngoài 0–604800 bị kẹp, sai kiểu thì bỏ trường, không từ chối file. `restoreBackup` trước đây ghi thẳng nội dung file, nay ghi bản đã chuẩn hoá.
- **Rà thêm, cùng loại lỗi "app tự tạo file không khôi phục được"** (đều tái hiện bằng test đỏ trước khi sửa, `backup-roundtrip.test.ts`):
  1. Xoá dữ liệu mẫu để lại điểm danh của em mẫu, bài tập trỏ tới giáo án mẫu, bài chấm của em thật trỏ tới bài tập mẫu đã xoá.
  2. Hoàn tác nhập danh sách để lại nhận xét, điểm danh, ghi chép trỏ tới em vừa gỡ.
  3. Ngày sai dạng (năm 5 chữ số, chuỗi rỗng) ghi được vào ngày sinh, ngày vào lớp, chuyển đi, điểm danh, nhận xét.
  Đã sửa ở nơi ghi. Ngoài ra lúc xuất file bỏ các liên kết và bản ghi mồ côi mà app không hiện ở đâu (`dropDanglingRefs`); lúc khôi phục bỏ qua dấu điểm danh của em không tồn tại và liên kết tới giáo án không tồn tại.
  Các trường khác đã đối chiếu với biểu mẫu và không thấy lệch: cài đặt, lớp, lịch, giáo án, kết quả, học liệu, bài tập, bài trắc nghiệm, lần giao, `parentContacts` (dùng chung một hàm kiểm với lúc ghi).
- **N2-02**: `src/lib/db/clear-sample.ts` tính trước cái gì xoá, cái gì giữ; việc xoá thật và hộp thoại dùng chung hàm này. Hộp thoại nêu tên lớp, lần giao, số bài làm bị ảnh hưởng, có nút sao lưu trước. Thay đổi kèm theo: lớp mẫu chỉ có kết quả/bài chấm của em mẫu thì không còn bị giữ lại thành lớp rỗng; ghi chép chủ nhiệm thật gắn với em mẫu nay được giữ (trước bị xoá), chỉ bỏ liên kết. Xem trước và thông báo khôi phục có số bài trắc nghiệm, lần giao, bài làm, lần trao đổi.
- **N2-05**: câu "Đang che" riêng cho kết quả trắc nghiệm và cho trang chỉ có đề. **N2-08**: nút banner ở màn hẹp ghi "Lịch hôm nay", một dòng. **N2-14**: vùng bấm "Bỏ thẻ" 44px.
- Sửa test cũ: `backup.test.ts` (fixture có thêm bảng mới), `m7-repo.test.ts` (một dòng: bài tập trỏ tới giáo án không tồn tại nay được nhận và bỏ liên kết, vì chính app cũ sinh ra trạng thái này).

### Kiểm tra (kết quả thật)
| Lệnh / luồng | Kết quả |
|---|---|
| `npx tsc --noEmit` | Không lỗi |
| `npm run lint` | 0 lỗi, 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` |
| `npm test` | 31 file, 546 test đạt |
| `npm run build` | Đạt |
| Chrome headless, cổng 3301 | Thêm/sửa số, tìm, ghi trao đổi, báo lỗi, đánh dấu xong + hoàn tác, xoá + hoàn tác, tải lại trang, sao chép mẫu, trình duyệt chặn sao chép: đạt; không có lỗi console |
| Bật "Che kết quả" | Ở 3 tab, hộp thoại đang mở, Trang chủ, hồ sơ, chế độ in của trang Phụ huynh: DOM và ô nhập không còn số điện thoại, `tel:`, `zalo.me`, nội dung trao đổi |
| Cỡ màn 390, 768, 1024, 1280, 1366, 1920 | Không tràn ngang (3 tab, Trang chủ, hồ sơ); ở 390 và 1366 trang Phụ huynh có vùng chạm từ 44px, chữ từ 15px |
| Khôi phục file có `elapsedSeconds` 691202 và -3598 qua giao diện | Đạt, thành 604800 và 0 |
| Sổ điểm, gõ nhận xét rồi 0,1 giây sau: Back / F5 / rời sang trang trống | Còn 8/8 / 8/8 / 8/8 |
| Sổ điểm, gõ nhận xét rồi F5 ngay (0 ms) | Còn 14/16 |

Ảnh: `_workspace/06-screens/phu-huynh/`.

### Chưa kiểm được / còn lại
- Chưa thử trên điện thoại thật, Safari, Firefox; chưa bấm mở Zalo hay cuộc gọi thật (chỉ kiểm địa chỉ link).
- Trường `soon*`/`milestone` trong `NavItem` không còn nơi dùng; chưa xoá.

### Sửa tiếp sau đó (25/12/2026)
- **S2-01**: `clampElapsed` trong `quiz-core.ts` dùng chung cho lúc làm bài, lúc ghi và lúc khôi phục. File cũ có nhận xét hoặc bài chấm của em/bài đã xoá nay khôi phục được: bỏ qua các bản ghi đó và báo số lượng ở phần xem trước (`summary.skipped`); ghi chép chủ nhiệm giữ chữ, chỉ bỏ liên kết. Bốn chỗ trong test cũ (yêu cầu từ chối cả file) đã đổi theo.
- **S2-02**: `DraftInput` ghi ngay phần đang chờ khi rời trang. Nếu tải lại/đóng tab lúc chưa kịp lưu thì trình duyệt hỏi lại. Thử lại: Back 0,1 giây, F5 0,1 giây, F5 0 ms đều còn 6/6.
- **T2-01**: hộp thoại trả focus trong cleanup của effect. **T2-02**: xoá `draft` khi nộp và khi cho làm lại. **T2-03**: `scope` của 24 đề viết bằng tên bài/chủ đề. **T2-04**: CSS cỡ nhỏ của tờ A4 chỉ áp cho màn hình (đề 25 câu còn 3 trang).
- **Nhẹ**: N2-01, 03, 04, 06, 07, 09, 10, 11, 12, 13, 14 đã sửa.
- Xoá `src/components/coming-soon.tsx` (không còn trang "Sắp có").

## 2026-12-29 — Xuất Word giáo án và trò chơi "Đố vui cả lớp"
- `lib/docx.ts` (tự dựng .docx, không thêm thư viện), `lib/lesson-docx.ts`; nút "Tải Word" ở trang in giáo án và thẻ "Hồ sơ để nộp".
- `/tro-choi`: dùng ngân hàng trắc nghiệm, cả lớp hoặc 2–4 đội, không lưu kết quả, không chấm/xếp hạng cá nhân (`lib/class-game.ts`). Thay thẻ mẫu ở Trang chủ (thẻ nay luôn hiện).
- Sidebar: ẩn thẻ mẹo khi màn cao dưới 900px, thu gọn thẻ giáo viên.
- Kiểm: 552 test, tsc, lint (0 lỗi), build; Chrome headless ở 390/1366/1920, sáng và tối. Chưa QA vòng độc lập, chưa thử trên máy chiếu thật.
